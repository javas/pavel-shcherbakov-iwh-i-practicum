# Welcome to the Integrating With HubSpot I: Foundations Practicum

This repository is for the Integrating With HubSpot I: Foundations course. This practicum is one of two requirements for receiving your Integrating With HubSpot I: Foundations certification. You must also take the exam and receive a passing grade (at least 75%).

To read the full directions, please go to the [practicum instructions](https://app.hubspot.com/academy/l/tracks/1092124/1093824/5493?language=en).

**Put your HubSpot developer test account custom objects URL link here:** https://app-eu1.hubspot.com/contacts/150049230/objects/2-259026245/views/all/list

___
## Tips:
- Commit to your repository often. Even if you make small tweaks to your code, it’s best to be committing to your repository frequently.
- The subject of the custom object is up to you. Feel free to get creative!
- Please create a test account and include your private app access token in your repo.
- Ensure you re-merge any working branches into the main branch.
- DO NOT ADD YOUR PRIVATE APP TOKEN TO YOUR REPOSITORY. 

## Pre-requisites:
- Using [Node](https://nodejs.org/en/download) and node packages
- Using [Express](https://expressjs.com/en/starter/installing.html)
- Using [Axios](https://axios-http.com/docs/intro)
- Using [Pug templating system](https://pugjs.org/api/getting-started.html)
- Using the command line
- Using [Git and GitHub](https://product.hubspot.com/blog/git-and-github-tutorial-for-beginners)

## Requirements
- All work must be your own. During the grading process we will check the revision history. Submissions that do not meet this requirement will not be considered.
- You must have at least two new routes in your index.js file and one new pug template for the homepage.
- You must create a developer test account and link to it in your README.md file. Submissions that do not meet this requirement will not be considered.

## Install and configure

Install the project dependencies:

```sh
npm install
```

Create or update the local `.env` file with the Service Key for the HubSpot
account:

```text
HUBSPOT_SERVICE_KEY=your_service_key
```

The key is loaded by dotenv and sent from the server as a Bearer token. It is
not rendered into HTML or sent to browser JavaScript. Keep `.env` private; it
is excluded by `.gitignore`, and credentials must never be committed.

## Run

```sh
node index.js
```

The application listens on port `3000` by default. Set `PORT` to use another
port. Run the automated route and integration tests with:

```sh
npm test
```

## Application routes

- `GET /` retrieves all Planets records from HubSpot and renders
  `views/homepage.pug`.
- `GET /update-cobj` renders the new-planet form in `views/updates.pug`.
- `POST /update-cobj` validates submitted values, creates a HubSpot record,
  and redirects to `/` after success.

The server uses the CRM schema API to resolve the Name, Diameter, and Mass
property internal names. It then uses the CRM objects API to retrieve records
with pagination or create a record. API errors are logged by status only and
shown to the user as safe, actionable messages.

## HubSpot schema

The Planets schema uses the `name` string property and the `diameter` and
`mass` number properties. The object schema is associated with Contacts.