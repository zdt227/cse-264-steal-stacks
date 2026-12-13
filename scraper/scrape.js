const cheerio = require("cheerio");
require("dotenv").config();

// Clery reporting page
const url = "https://campussafety.lehigh.edu/police/crime-log"

///////////////////// DB setup taken from HW 7 \\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\

// Database connection
const { Pool } = require("pg");

const pool = new Pool({
    // The class database only accepts encrypted connections.
    // rejectUnauthorized: false skips checking the server's certificate, which is
    // fine for a class project but not something to copy into a real app.
    ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: false } : false,

    // Your database account can have at most 5 connections open at once,
    // and DBeaver uses some of those. Keep this pool small.
    max: 3,
});

///////////////////// DB setup taken from HW 7 \\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\

// Regex used to get all the text after a colon
const regex = /^[^:]*:/;

// Array used to store all the previously recorded incidents so we don't insert a duplicate
let already_present_incidents = []
// Stores the incidents that are going to be added to the database
const incidents = []

// Helper function used to convert the timestamps retrieved by the scraper to a format
// that can be inserted into the database
String.prototype.convertToTimestamp =  function() {
    const date = new Date(this.replace(" - ", " "));
    return date;
}

// This function is used to get all the new incidents that are present on the Clery page.
// It uses Cheerio to accomplish this and obtains each table attribute by manually
// traversing over the HTML. For more information on the page's structure see
// HTML/ReportingSection.html or HTML/CleryPage.html
//
// @param page - The url of the web page we're going to scrape
async function getNewIncidents(page) {
    try {
        const response = await fetch(page);
        const data = await response.text();

        const $ = cheerio.load(data);

        // We can extract the HTML by searching for an element's class (see ReportingSection.html)
        const incident_rows = $(".views-row");
        incident_rows.each(function() {
            const report_number = $(this).find(".views-field.views-field-field-report-number .field-content div").text().trim().replace(regex, "").trim();
            // console.log(report_number);
            const reported_on = $(this).find(".views-field.views-field-field-reported-on .field-content div").text().trim().replace(regex, "").trim().convertToTimestamp();
            // console.log(reported_on);
            const time = $(this).find(".views-field.views-field-field-incident-date-time .field-content div").text().trim().replace(regex, "").trim().convertToTimestamp();
            // console.log(time);
            const disposition = $(this).find(".views-field.views-field-field-disposition .field-content div").text().trim().replace(regex, "").trim().replace();
            // console.log(disposition);
            // const type = $(this).find(".views-field.views-field-field-incident-type .field-content div").text().trim().replace(regex, "").trim();
            const type = $(this).find(".views-field.views-field-field-incident-type .field-content div").text().trim().replace(regex, "").trim().replace("Incident Type:", ",");
            // if (type.includes(",")) { let type_list = type.split(","); console.log(type_list); }
            // else { console.log(type); }
            const location = $(this).find(".views-field.views-field-field-incident-location .field-content div").text().trim().replace(regex, "").trim();
            // console.log(location);
            const body = $(this).find(".views-field.views-field-field-body .field-content p").text().trim().replace(regex, "").trim();
            // console.log(body);

            // Handle incidents with multiple types
            if (type.includes(",")) {
                let type_list = type.split(",");
                // console.log(type_list);
                for (t of type_list) {
                    incidents.push({report_number, location, type: t.trim(), disposition, time, reported_on, body});
                }
            }
            else {
                // console.log(type);
                incidents.push({report_number, location, type, disposition, time, reported_on, body});
            }
        })
    }
    catch (error) {
        console.error(error);
    }
}

// Function used to get the report numbers of previous incidents.
// The primary key for incidents is the report number and type
// which is why we have to store these as a pair in the
// already_present_incidents array.
async function getOldIncidents() {
    const query = `
        SELECT report_number, type
        FROM INCIDENTS
    `;
    const result = await pool.query(query);
    result.rows.forEach(result => {
        already_present_incidents.push({
            report_number: result.report_number,
            type: result.type
        });
    });
}

// This method is used to insert incidents into our database.
// It checks the already_present_incidents array to make sure
// we aren't inserting any duplicates and then performs an
// insert on the incidents table.
//
// @param incident - The incident that's going to be inserted
//                   into the incidents table.
async function insertIncident(incident) {
    // Only insert a row if that row doesn't already exist
    const exists = already_present_incidents.some(row => row.report_number == incident.report_number && row.type === incident.type);
    if (exists) { return; }

    const query = `
        INSERT into INCIDENTS(report_number, location, type, disposition, time, reported_on, body)
        VALUES($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
        ;
    `;

    // console.log(incident.report_number);
    // console.log(incident.location);
    // console.log(incident.type);
    // console.log(incident.disposition);
    // console.log(incident.time);
    // console.log(incident.reported_on);
    // console.log(incident.body);

    // {report_number, location, type, disposition, time, reported_on, body}
    await pool.query(query, [
        incident.report_number,
        incident.location,
        incident.type,
        incident.disposition,
        incident.time,
        incident.reported_on,
        incident.body
    ]);
}


// Dispatcher function to call all the helper methods.
// We first get all the old incidents to ensure we don't
// insert any duplicate rows, and then we get all the
// incidents present on each page of the Clery reporting URL.
// Finally, we call the insertIncidentFunction on every
// incident in the incidents array allowing us to insert
// all the newly discovered incidents into our database.
async function insertIncidents() {
    await getOldIncidents();
    // Clery reporting page has a max page count of 12
    for (i = 0; i < 12; i++) {
        await getNewIncidents(url + `?page=${i}`);
    }

    incidents.forEach(incident => insertIncident(incident) );
}

// Starts the program
insertIncidents();