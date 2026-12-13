// This probably should go in the root of the directory, but I didn't feel like making a new .env file

require("dotenv").config();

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

// Updates all users' balances. The max balance is 500 credits
async function updateBalances(){
    const query = `
        UPDATE users
        SET balance =
        CASE
            WHEN balance <= 400 THEN balance + 100
            ELSE 500.00
        END
        ;
    `
    await pool.query(query);
}

// Starts the program
updateBalances();