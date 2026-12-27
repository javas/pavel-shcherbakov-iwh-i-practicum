const axios = require('axios');

const API_BASE_URL = process.env.HUBSPOT_API_BASE_URL || 'https://api.hubapi.com';
const OBJECT_TYPE_ID = process.env.HUBSPOT_OBJECT_TYPE_ID || '2-259026245';
const hubspotApi = axios.create({ baseURL: API_BASE_URL });

function getAuthHeaders() {
    const serviceKey = process.env.HUBSPOT_SERVICE_KEY;
    if (!serviceKey) {
        throw new Error('HUBSPOT_SERVICE_KEY is not configured');
    }

    return { Authorization: `Bearer ${serviceKey}` };
}

async function getPlanets() {
    const headers = getAuthHeaders();
    const schemaResponse = await hubspotApi.get(`/crm/v3/schemas/${OBJECT_TYPE_ID}`, { headers });
    const definitions = schemaResponse.data.properties || [];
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

module.exports = { getPlanets };
