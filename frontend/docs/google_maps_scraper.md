# 📍 Google Maps Scraper — Apify Reference

> **Last Updated**: 2026-05-28

---

## ClientHunter Pro Usage

ClientHunter Pro uses the **Apify Google Maps Scraper** actor to scrape business leads.

| Setting | Value |
|---------|-------|
| **Actor ID** | `nwua9Gu5YrADL7ZDj` |
| **Called by** | `Backend/LIvekitAIVoice/pipeline_scraper.py` — `start_apify_run()` |
| **Triggered from** | Frontend pipeline page → `POST /pipeline-api/pipeline/start` → FastAPI → Apify |
| **Results saved** | Apify webhook → `POST /api/pipeline/webhook/apify` → `fetch_and_save_leads()` → Supabase `leads` table |

### Project-Specific Parameters

```json
{
  "searchStringsArray": ["<businessType>"],
  "locationQuery": "<location>",
  "maxCrawledPlacesPerSearch": 100,
  "scrapeContacts": true,
  "scrapeSocialMediaProfiles": {
    "facebooks": true,
    "instagrams": true,
    "youtubes": true,
    "tiktoks": true,
    "twitters": true
  },
  "maximumLeadsEnrichmentRecords": 10,
  "skipClosedPlaces": true,
  "language": "en",
  "website": "withoutWebsite",
  "placeMinimumStars": "three"
}
```

> **Key overrides from defaults**:
> - `website: "withoutWebsite"` — Only scrape businesses WITHOUT existing websites (our primary target)
> - `placeMinimumStars: "three"` — Skip low-rated businesses
> - `skipClosedPlaces: true` — Skip temporarily or permanently closed places
> - `scrapeContacts: true` + all social media enabled — Maximize contact data for scoring

### How Webhook Works

Apify sends two webhook events. Our backend registers both:

```
ACTOR.RUN.SUCCEEDED → /api/pipeline/webhook/apify (triggers lead processing)
ACTOR.RUN.FAILED    → /api/pipeline/webhook/apify (marks pipeline as failed)
ACTOR.RUN.TIMED_OUT → /api/pipeline/webhook/apify (marks pipeline as failed)
ACTOR.RUN.ABORTED   → /api/pipeline/webhook/apify (marks pipeline as failed)
```

The webhook payload includes `runId`, `datasetId`, `status`, `businessType`, `location`, and `variables` (the full credentials dict, so the backend can access Supabase without hardcoded env vars).

### Lead Filtering

`fetch_and_save_leads()` skips items where:
- `title` or `address` is missing
- `permanentlyClosed` is `True`
- `businessStatus` is `"PERMANENTLY_CLOSED"`

---

## What is Google Maps Scraper?

Google Maps Scraper lets you extract business data from Google Maps, helping you generate leads, analyze competitors, and fuel growth with just a few clicks.

*   **Generate qualified leads**: extract business names, websites, emails, and phone numbers to build prospect lists for your sales team.
*   **Track competitors across regions**: monitor where competitors operate, how they’re rated, and how many reviews they’ve received.
*   **Perform market analysis**: analyze market saturation, identify service gaps, or benchmark local businesses by size, rating, and visibility.
*   **Support partnerships**: discover top-rated or high-volume locations for outreach and collaboration.
*   **Automate research workflows**: replace manual search tasks with repeatable workflows that keep datasets fresh and consistent.

The scraper expands Google Maps data extraction beyond the limitations of the official Google Places API and bypasses the limitation of Google Maps of displaying (and scraping) no more than 120 places per area.

## What data does Google Maps Scraper extract?

| Field | Data Points |
| :--- | :--- |
| **🔗 Title/place name** | 📝 Subtitle, category, place ID, and URL |
| **📍 Address** | 🌍 Location, plus code and exact coordinates |
| **☎️ Phone number** | 🌐 Website, if available |
| **📝 Company contact details** | Company email, phone number, and social media profiles (from website) |
| **🎯 Business leads enrichment** | Full name, work email address, phone number, job title, LinkedIn profile |
| **📱 Social media enrichment** | Detailed profile data for Facebook, Instagram, YouTube, TikTok, Twitter |
| **📊 Reviews & Ratings** | Review count, review distribution, Average rating (totalScore) |
| **📸 Media** | List of images |
| **🏨 Hotel Info** | Hotel booking URL and price + nearby hotels |
| **🔒 Status** | Temporarily or permanently closed status |
| **🙋 Engagement** | Updates from customers & Questions and answers |
| **🔍 Search Insights** | People also search |
| **🏷 Menu & Pricing** | Menu, Price bracket |
| **🧑🍳 Hours** | Opening hours, Popular times (histogram & live occupancy) |
| **🪑 Reservations** | Table reservation provider |
| **🛍 Venues** | Multiple businesses located within indoor venues (malls, centers) |

## Key Abilities
*   **Extract anything**: Names, addresses, websites, phone numbers, ratings, review counts, categories, or opening hours.
*   **Flexible search**: Scrape using search query, category, location, coordinates, or URL.
*   **Define area**: Focus on specific locations or set a wide area using coordinates or geolocation parameters.
*   **Flexible output**: Export data into JSON, CSV, Excel, XML, HTML.
*   **Integrations**: Use webhooks or MCP server to connect with Make, Zapier, etc.
*   **Add-ons**: Paid add-ons for further enrichment (contacts, images, reviews).

## ⬇️ Input

The input should be either a Google Maps URL or a location in combination with a search term.

### Apify Client Example (Node.js)

```javascript
import { ApifyClient } from 'apify-client';

// Initialize the ApifyClient with API token
const client = new ApifyClient({
    token: '<YOUR_API_TOKEN>',
});

// Prepare Actor input
const input = {
    "searchStringsArray": [
        "restaurant"
    ],
    "locationQuery": "New York, USA",
    "maxCrawledPlacesPerSearch": 50,
    "language": "en",
    "categoryFilterWords": [
        "pizza",
        "italian"
    ],
    "searchMatching": "all",
    "placeMinimumStars": "",
    "website": "allPlaces",
    "skipClosedPlaces": false,
    "scrapePlaceDetailPage": false,
    "scrapeTableReservationProvider": false,
    "includeWebResults": false,
    "scrapeDirectories": false,
    "maxQuestions": 0,
    "scrapeContacts": false,
    "scrapeSocialMediaProfiles": {
        "facebooks": false,
        "instagrams": false,
        "youtubes": false,
        "tiktoks": false,
        "twitters": false
    },
    "maximumLeadsEnrichmentRecords": 0,
    "leadsEnrichmentDepartments": [
        "sales",
        "marketing"
    ],
    "verifyLeadsEnrichmentEmails": false,
    "maxReviews": 0,
    "reviewsStartDate": "2024-01-01",
    "reviewsSort": "newest",
    "reviewsFilterString": "",
    "reviewsOrigin": "all",
    "scrapeReviewsPersonalData": true,
    "maxImages": 0,
    "scrapeImageAuthors": false,
    "countryCode": "US",
    "city": "New York",
    "state": "New York",
    "county": "New York County",
    "postalCode": "10001",
    "customGeolocation": {
        "type": "Point",
        "coordinates": [
            -73.9857,
            40.7484
        ]
    },
    "startUrls": [
        {
            "url": "https://www.google.com/maps/place/Yellowstone+National+Park/@44.5857951,-110.5140571,9z/data=!3m1!4b1!4m5!3m4!1s0x5351e55555555555:0xaca8f930348fe1bb!8m2!3d44.427963!4d-110.588455?hl=en-GB"
        }
    ],
    "placeIds": [
        "ChIJabcdEFGHijklMNOPqrstUVWX"
    ],
    "allPlacesNoSearchAction": ""
};

(async () => {
    // Run the Actor and wait for it to finish
    const run = await client.actor("nwua9Gu5YrADL7ZDj").call(input);

    // Fetch and print Actor results from the run's dataset (if any)
    console.log('Results from dataset');
    const { items } = await client.dataset(run.defaultDatasetId).listItems();
    items.forEach((item) => {
        console.dir(item);
    });
})();
```

### Search Terms
We recommend using search terms that are distinct or overlap only slightly.
*   **Good**: `[restaurant, bar, pub, cafe, buffet, ice cream, tea house]`
*   **Bad**: `[restaurant, restaurants, chinese restaurant, cafe, coffee, coffee shop, takeout]`

### Categories
Categories can be used to narrow down results. However, be careful with synonyms. Google has thousands of categories; ensure you list all relevant ones (e.g., *Divorce lawyer*, *Divorce service*, and *Divorce attorney*).

### Search without Geolocation
Using only a search term (e.g., "restaurants in Berlin") or a direct URL will limit results to a **maximum of 120** due to Google's single-page scroll limitation.

### Direct Place IDs or URLs
You can upload direct Place IDs or URLs to bypass the search step (part of a paid add-on).

## ⬆️ Output

Results are stored in a dataset viewable as a table, JSON, or map.
*   **Table view**: Can be sorted by contact info, rating, reviews, etc.
*   **JSON file**: Provides comprehensive data including `additionalInfo`, `openingHours`, `reviews`, and `peopleAlsoSearch`.

### 🏢 Company Contacts Enrichment
Extracts Instagram, Facebook, LinkedIn, YouTube, TikTok, and Twitter links.

### 👥 Business Leads Enrichment
Extracts decision-maker details like Full Name, LinkedIn Profile, Job Title, Department, and Seniority.

### ✅ Add-on: Email Verification
When `verifyLeadsEnrichmentEmails` is enabled, results include:
*   `ok`: Valid/deliverable.
*   `invalid`: Non-existent.
*   `disposable`: Temporary.
*   `catch_all` / `unknown` / `error`: Undetermined.

---

## 📍📡 Geolocation & Custom Areas

### Pinpoint Accuracy
Use specific fields for country, state, county, city, and postal code for more precision than free text.

### Custom Search Area
Use GeoJSON (Polygon, MultiPolygon, or Point/Circle) for custom boundaries.
*   **Polygon**: A set of points defining an area (first and last points must be identical).
*   **Circle**: Point type with `radiusKm`.

---

## ❓ FAQ

### How does it work?
It automates the manual process of searching Google Maps, scrolling for results, and copying data from individual pages.

### Disadvantages of Official Google Maps API?
The official API caps results at 60 per search and lacks data like "Popular Times" histograms. This scraper has no such limits and is more cost-effective.

### Can I scrape multiple locations?
Use the **Google Maps Scraper Orchestrator** to handle a list of locations and merge results.

### Can I extract reviews?
Yes, including review text, stars, owner responses, and reviewer details. You can export one review per row using the `&view=reviews` parameter.

### Is it legal?
Web scraping of publicly available data is generally legal. However, you must respect personal data regulations and Google's Terms of Use.
