const axios = require('axios');

const API_BASE_URL = process.env.HUBSPOT_API_BASE_URL || 'https://api.hubapi.com';
const OBJECT_TYPE_ID = process.env.HUBSPOT_OBJECT_TYPE_ID || '2-259026245';
const hubspotApi = axios.create({ baseURL: API_BASE_URL });
let propertyNamesPromise;

function getAuthHeaders() {
    const serviceKey = process.env.HUBSPOT_SERVICE_KEY;
    if (!serviceKey) {
        throw new Error('HUBSPOT_SERVICE_KEY is not configured');
    }

    return { Authorization: `Bearer ${serviceKey}` };
}

async function getPlanetPropertyNames(headers) {
    if (!propertyNamesPromise) {
        propertyNamesPromise = hubspotApi
            .get(`/crm-object-schemas/v3/schemas/${OBJECT_TYPE_ID}`, { headers })
            .then(response => {
                const definitions = response.data.properties || [];
                const properties = {};

                for (const label of ['Name', 'Diameter', 'Mass']) {
                    const definition = definitions.find(
                        property => property.label.toLowerCase() === label.toLowerCase()
                    );
                    if (!definition) {
                        throw new Error(`HubSpot schema is missing the ${label} property`);
                    }
                    properties[label] = definition.name;
                }

                return properties;
            })
            .catch(error => {
                propertyNamesPromise = undefined;
                throw error;
            });
        }

    return propertyNamesPromise;
}

async function getPlanets() {
    const headers = getAuthHeaders();
    const properties = await getPlanetPropertyNames(headers);
    const results = [];
    let after;

    do {
        const response = await hubspotApi.get(`/crm/v3/objects/${OBJECT_TYPE_ID}`, {
            headers,
            params: {
                limit: 100,
                properties: Object.values(properties).join(','),
                ...(after ? { after } : {})
            }
        });
        const page = response.data;
        results.push(...page.results);
        after = page.paging && page.paging.next && page.paging.next.after;
    } while (after);

    return results.map(record => ({
        name: record.properties[properties.Name],
        diameter: record.properties[properties.Diameter],
        mass: record.properties[properties.Mass]
    }));
}

async function createPlanet({ name, diameter, mass }) {
    const headers = getAuthHeaders();
    const properties = await getPlanetPropertyNames(headers);

    const response = await hubspotApi.post(`/crm/v3/objects/${OBJECT_TYPE_ID}`, {
        properties: {
            [properties.Name]: name,
            [properties.Diameter]: diameter,
            [properties.Mass]: mass
        }
    }, { headers });

    return response.data;
}

module.exports = { createPlanet, getPlanets };
