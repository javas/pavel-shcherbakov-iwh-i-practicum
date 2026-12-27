const assert = require('node:assert/strict');
const http = require('node:http');
const { after, before, test } = require('node:test');

let appServer;
let upstreamServer;
let appPort;
let schemaRequests = 0;
let recordPages = 0;
let createRequests = 0;
let createdProperties;
const testServiceKey = 'test-only-service-key';

function listen(server) {
    return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => {
            server.removeListener('error', reject);
            resolve(server.address().port);
        });
    });
}

function close(server) {
    return new Promise((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
    });
}

function sendJson(response, status, body) {
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(body));
}

function appRequest(path, body) {
    return new Promise((resolve, reject) => {
        const request = http.request({
            hostname: '127.0.0.1',
            port: appPort,
            path,
            method: body === undefined ? 'GET' : 'POST',
            headers: body === undefined ? {} : {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Content-Length': Buffer.byteLength(body)
            }
        }, response => {
            let content = '';
            response.setEncoding('utf8');
            response.on('data', chunk => content += chunk);
            response.on('end', () => resolve({
                status: response.statusCode,
                location: response.headers.location,
                content
            }));
        });

        request.on('error', reject);
        if (body !== undefined) request.write(body);
        request.end();
    });
}

before(async () => {
    upstreamServer = http.createServer((request, response) => {
        if (request.headers.authorization !== `Bearer ${testServiceKey}`) {
            return sendJson(response, 401, { message: 'Unauthorized' });
        }

        if (request.method === 'GET' &&
            request.url === '/crm-object-schemas/v3/schemas/2-259026245') {
            schemaRequests += 1;
            return sendJson(response, 200, {
                properties: [
                    { name: 'planet_name', label: 'Name' },
                    { name: 'planet_diameter', label: 'Diameter' },
                    { name: 'planet_mass', label: 'Mass' }
                ]
            });
        }

        if (request.method === 'GET' &&
            request.url.startsWith('/crm/v3/objects/2-259026245?')) {
            recordPages += 1;
            const isSecondPage = request.url.includes('after=page-2');
            const record = isSecondPage
                ? { name: 'Test Beta', diameter: '20', mass: '2' }
                : { name: 'Test Alpha', diameter: '10', mass: '1' };

            return sendJson(response, 200, {
                results: [{ properties: {
                    planet_name: record.name,
                    planet_diameter: record.diameter,
                    planet_mass: record.mass
                } }],
                ...(isSecondPage ? {} : { paging: { next: { after: 'page-2' } } })
            });
        }

        if (request.method === 'POST' && request.url === '/crm/v3/objects/2-259026245') {
            createRequests += 1;
            let body = '';
            request.setEncoding('utf8');
            request.on('data', chunk => body += chunk);
            request.on('end', () => {
                const payload = JSON.parse(body);
                if (payload.properties.planet_name === 'API failure') {
                    return sendJson(response, 500, { message: 'Test API failure' });
                }
                createdProperties = payload.properties;
                return sendJson(response, 201, { id: 'test-record-id' });
            });
            return;
        }

        return sendJson(response, 404, { message: 'Unexpected test request' });
    });

    const upstreamPort = await listen(upstreamServer);
    process.env.HUBSPOT_API_BASE_URL = `http://127.0.0.1:${upstreamPort}`;
    process.env.HUBSPOT_SERVICE_KEY = testServiceKey;
    const app = require('../index');
    appServer = http.createServer(app);
    appPort = await listen(appServer);
});

after(async () => {
    if (appServer) await close(appServer);
    if (upstreamServer) await close(upstreamServer);
});

test('homepage, form validation, creation, and safe API errors', async () => {
    const homepage = await appRequest('/');
    assert.equal(homepage.status, 200);
    assert.match(homepage.content, /<title>Custom Object Table<\/title>/);
    assert.match(homepage.content, /Test Alpha/);
    assert.match(homepage.content, /Test Beta/);
    assert.equal(recordPages, 2, 'the next-page cursor is followed');
    assert.equal(schemaRequests, 1, 'schema properties are cached');

    const form = await appRequest('/update-cobj');
    assert.equal(form.status, 200);
    assert.match(form.content, /Update Custom Object Form \| Integrating With HubSpot I Practicum/);
    assert.match(form.content, /Return to the homepage/);
    assert.match(form.content, /type="submit"/);

    const empty = await appRequest('/update-cobj', 'name=&diameter=&mass=');
    assert.equal(empty.status, 400);
    const invalidNumber = await appRequest(
        '/update-cobj',
        'name=Test+Gamma&diameter=-1&mass=2'
    );
    assert.equal(invalidNumber.status, 400);
    assert.equal(createRequests, 0, 'invalid forms never reach the CRM create endpoint');

    const created = await appRequest(
        '/update-cobj',
        'name=Test+Gamma&diameter=1430&mass=0.0005'
    );
    assert.equal(created.status, 302);
    assert.equal(created.location, '/');
    assert.deepEqual(createdProperties, {
        planet_name: 'Test Gamma',
        planet_diameter: 1430,
        planet_mass: 0.0005
    });

    const failed = await appRequest(
        '/update-cobj',
        'name=API+failure&diameter=40&mass=4'
    );
    assert.equal(failed.status, 502);
    assert.match(failed.content, /HubSpot could not create this planet/);
    assert.match(failed.content, /value="API failure"/);
    assert.doesNotMatch(failed.content, new RegExp(testServiceKey));
});
