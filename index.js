require('dotenv').config();

const express = require('express');
const { createPlanet, getPlanets } = require('./services/hubspot');

const app = express();

app.set('view engine', 'pug');
app.set('views', `${__dirname}/views`);
app.use(express.static(`${__dirname}/public`));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const UPDATE_FORM_TITLE = 'Update Custom Object Form | Integrating With HubSpot I Practicum';

function isPositiveNumber(value) {
    return /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) &&
        Number.isFinite(Number(value)) &&
        Number(value) > 0;
}

app.get('/', async (req, res) => {
    try {
        const planets = await getPlanets();
        res.render('homepage', { planets, error: null });
    } catch (error) {
        const status = error.response ? error.response.status : error.code;
        console.error('HubSpot API request failed; status:', status || 'unknown');
        res.status(502).render('homepage', {
            planets: [],
            error: 'Planet records are temporarily unavailable. Please try again later.'
        });
    }
});

app.get('/update-cobj', (req, res) => {
    res.render('updates', {
        title: UPDATE_FORM_TITLE,
        values: {},
        error: null
    });
});

app.post('/update-cobj', async (req, res) => {
    const body = req.body || {};
    const values = {
        name: typeof body.name === 'string' ? body.name.trim() : '',
        diameter: typeof body.diameter === 'string' ? body.diameter.trim() : '',
        mass: typeof body.mass === 'string' ? body.mass.trim() : ''
    };
    if (!values.name || !values.diameter || !values.mass ||
        !isPositiveNumber(values.diameter) || !isPositiveNumber(values.mass)) {
        return res.status(400).render('updates', {
            title: UPDATE_FORM_TITLE,
            values,
            error: 'Enter a name and positive numeric values for diameter and mass.'
        });
    }

    try {
        await createPlanet({
            name: values.name,
            diameter: Number(values.diameter),
            mass: Number(values.mass)
        });
        return res.redirect('/');
    } catch (error) {
        const status = error.response ? error.response.status : error.code;
        console.error('HubSpot record creation failed; status:', status || 'unknown');
        return res.status(502).render('updates', {
            title: UPDATE_FORM_TITLE,
            values,
            error: 'HubSpot could not create this planet. Check the values and try again.'
        });
    }
});

if (require.main === module) {
    const port = process.env.PORT || 3000;
    app.listen(port, () => console.log(`Listening on http://localhost:${port}`));
}

module.exports = app;
