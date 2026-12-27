require('dotenv').config();

const express = require('express');
const { getPlanets } = require('./services/hubspot');

const app = express();

app.set('view engine', 'pug');
app.set('views', `${__dirname}/views`);
app.use(express.static(`${__dirname}/public`));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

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

app.listen(3000, () => console.log('Listening on http://localhost:3000'));
