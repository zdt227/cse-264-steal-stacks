## Author: Zachary Treichler

## Description

This folder contains all files required for the web scraping portion of the project. The scraper is located inside of scrape.js and uses cheerio to parse the HTML located at the url: https://campussafety.lehigh.edu/police/crime-log. Once the page content has been parsed, it is inserted into the "Incidents" database table for use with the backend.

The reason why this works so well is that the Clery reporting page stores all of the data directly inside of the HTML. This means that we don't have to use any fancy libraries to decipher the page's content and can instead look directly at what's inside of the HTML body

Web scraping can be triggered in two ways:
1. Autonomously using a github action
2. Manually by navigating into the scraper folder and running the command node scrape.js

Somewhat unrelated to scraping, there is also a file used to update the balances of users called update_balances.js. Similar to the scraper, this is also triggered by a github action.

## Libraries needed

* npm install cheerio
* npm install pg
* npm install dotenv

## References Used

* Cheerio Tutorial: https://www.youtube.com/watch?v=cQ6TRZG3oXI&t=170s
* Accessing HTML elements using Cheerio: https://cheerio.js.org/docs/basics/selecting/
* Workflow Tutorial: https://www.youtube.com/watch?v=Y0SM9qKzVQg&t=246s
* Github Workflow Documentation: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax
* Accessing env Variables in a Workflow: https://stackoverflow.com/questions/66521958/how-to-access-environment-secrets-from-a-github-workflow
* Finding a pair in an array: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/find
* Used to configure CRON scheduling: https://www.w3schools.com/tools/tool_cron_builder.php