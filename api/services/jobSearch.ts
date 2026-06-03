import axios from "axios";
import * as cheerio from "cheerio";

export interface JobResult {
  title: string;
  company: string;
  location: string;
  description: string;
  requirements: string;
  salary: string | null;
  jobType: string | null;
  source: "linkedin" | "indeed" | "computrabajo" | "bumeran" | "google_jobs";
  sourceUrl: string;
  postedAt: string | null;
  relevanceScore?: number;
}

const TARGET_LOCATIONS = ["Toluca", "Metepec", "Lerma", "San Mateo Atenco"];

function isInTargetArea(location: string): boolean {
  const lower = location.toLowerCase();
  return TARGET_LOCATIONS.some(loc => lower.includes(loc.toLowerCase()));
}

// ─── LinkedIn Job Search ───
export async function searchLinkedIn(query: string, locations: string[] = TARGET_LOCATIONS): Promise<JobResult[]> {
  try {
    const jobs: JobResult[] = [];
    const locationStr = locations.join(" OR ");

    const url = `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=${encodeURIComponent(query)}&location=${encodeURIComponent(locationStr)}&f_TPR=r604800&start=0`;

    const response = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html",
        "Accept-Language": "es-MX,es;q=0.9",
      },
      timeout: 15000,
    });

    const $ = cheerio.load(response.data);
    const jobCards = $(".base-card");

    jobCards.each((_, el) => {
      const title = $(el).find(".base-search-card__title").text().trim();
      const company = $(el).find(".base-search-card__subtitle").text().trim();
      const location = $(el).find(".job-search-card__location").text().trim();
      const link = $(el).find("a.base-card__full-link").attr("href") || "";
      const timeAgo = $(el).find("time").text().trim();

      if (title && company && location) {
        jobs.push({
          title,
          company,
          location,
          description: "",
          requirements: "",
          salary: null,
          jobType: null,
          source: "linkedin",
          sourceUrl: link,
          postedAt: timeAgo || null,
        });
      }
    });

    return jobs.filter(j => isInTargetArea(j.location));
  } catch (err) {
    console.error("LinkedIn search error:", err);
    return [];
  }
}

// ─── Indeed Mexico Search ───
export async function searchIndeed(query: string, locations: string[] = TARGET_LOCATIONS): Promise<JobResult[]> {
  try {
    const jobs: JobResult[] = [];

    for (const loc of locations) {
      try {
        const url = `https://mx.indeed.com/jobs?q=${encodeURIComponent(query)}&l=${encodeURIComponent(loc + ", Estado de México")}&fromage=7`;

        const response = await axios.get(url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "text/html",
            "Accept-Language": "es-MX,es;q=0.9",
          },
          timeout: 15000,
        });

        const $ = cheerio.load(response.data);

        $("[data-testid='slider_container']").each((_, el) => {
          const title = $(el).find("h2.jobTitle a").text().trim() || $(el).find(".jobTitle").text().trim();
          const company = $(el).find("[data-testid='company-name']").text().trim();
          const location = $(el).find("[data-testid='text-location']").text().trim() || loc;
          const salary = $(el).find("[data-testid='job-salary']").text().trim() || null;
          const snippet = $(el).find(".jobMetaDataGroup").text().trim() || "";
          const link = "https://mx.indeed.com" + ($(el).find("h2.jobTitle a").attr("href") || "");

          if (title && company) {
            jobs.push({
              title,
              company,
              location,
              description: snippet,
              requirements: "",
              salary,
              jobType: null,
              source: "indeed",
              sourceUrl: link,
              postedAt: null,
            });
          }
        });
      } catch (e) {
        console.error(`Indeed error for ${loc}:`, e);
      }
    }

    return jobs.filter(j => isInTargetArea(j.location));
  } catch (err) {
    console.error("Indeed search error:", err);
    return [];
  }
}

// ─── Computrabajo Mexico Search ───
export async function searchComputrabajo(query: string, locations: string[] = TARGET_LOCATIONS): Promise<JobResult[]> {
  try {
    const jobs: JobResult[] = [];

    for (const loc of locations) {
      try {
        const url = `https://www.computrabajo.com.mx/ofertas-de-trabajo/?q=${encodeURIComponent(query)}&prov=15&localidad=${encodeURIComponent(loc)}`;

        const response = await axios.get(url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "text/html",
            "Accept-Language": "es-MX,es;q=0.9",
          },
          timeout: 15000,
        });

        const $ = cheerio.load(response.data);

        $("div.bRS.bClick").each((_, el) => {
          const title = $(el).find("h2.tO").text().trim();
          const company = $(el).find("p.dC").text().trim();
          const location = $(el).find("div.dF").text().trim() || loc;
          const snippet = $(el).find("p.w100").text().trim() || "";
          const link = "https://www.computrabajo.com.mx" + ($(el).find("a.js-o-link").attr("href") || "");

          if (title && company) {
            jobs.push({
              title,
              company,
              location,
              description: snippet,
              requirements: "",
              salary: null,
              jobType: null,
              source: "computrabajo",
              sourceUrl: link,
              postedAt: null,
            });
          }
        });
      } catch (e) {
        console.error(`Computrabajo error for ${loc}:`, e);
      }
    }

    return jobs.filter(j => isInTargetArea(j.location));
  } catch (err) {
    console.error("Computrabajo search error:", err);
    return [];
  }
}

// ─── Bumeran Mexico Search ───
export async function searchBumeran(query: string, locations: string[] = TARGET_LOCATIONS): Promise<JobResult[]> {
  try {
    const jobs: JobResult[] = [];

    for (const loc of locations) {
      try {
        const url = `https://www.bumeran.com.mx/empleos-busqueda-${encodeURIComponent(query.replace(/\s+/g, "-"))}-${encodeURIComponent(loc.toLowerCase().replace(/\s+/g, "-"))}-estado-de-mexico.html`;

        const response = await axios.get(url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "text/html",
            "Accept-Language": "es-MX,es;q=0.9",
          },
          timeout: 15000,
        });

        const $ = cheerio.load(response.data);

        $("div.aviso").each((_, el) => {
          const title = $(el).find("h3.titulo").text().trim();
          const company = $(el).find("div.empresa").text().trim();
          const location = $(el).find("div.localidad").text().trim() || loc;
          const link = $(el).find("a").attr("href") || "";
          const fullLink = link.startsWith("http") ? link : `https://www.bumeran.com.mx${link}`;

          if (title && company) {
            jobs.push({
              title,
              company,
              location,
              description: "",
              requirements: "",
              salary: null,
              jobType: null,
              source: "bumeran",
              sourceUrl: fullLink,
              postedAt: null,
            });
          }
        });
      } catch (e) {
        console.error(`Bumeran error for ${loc}:`, e);
      }
    }

    return jobs.filter(j => isInTargetArea(j.location));
  } catch (err) {
    console.error("Bumeran search error:", err);
    return [];
  }
}

// ─── Google Jobs via SerpApi ───
export async function searchGoogleJobs(query: string, locations: string[] = TARGET_LOCATIONS): Promise<JobResult[]> {
  try {
    const apiKey = process.env.SERPAPI_KEY;
    if (!apiKey) {
      console.error("SERPAPI_KEY not configured");
      return [];
    }

    const jobs: JobResult[] = [];
    const locationStr = locations.join(", ");

    const { getJson } = await import("serpapi");
    const results = await getJson({
      engine: "google_jobs",
      q: `${query} en ${locationStr}, Estado de Mexico`,
      hl: "es",
      gl: "mx",
      api_key: apiKey,
    });

    if (results.jobs_results) {
      for (const job of results.jobs_results) {
        if (job.title && job.company_name) {
          const jobLocation = job.location || locationStr;
          jobs.push({
            title: job.title,
            company: job.company_name,
            location: jobLocation,
            description: job.description || "",
            requirements: job.extensions ? job.extensions.join(" ") : "",
            salary: job.detected_extensions?.salary || null,
            jobType: job.detected_extensions?.schedule_type || null,
            source: "google_jobs",
            sourceUrl: job.share_link || "",
            postedAt: job.detected_extensions?.posted_at || null,
          });
        }
      }
    }

    return jobs.filter(j => isInTargetArea(j.location));
  } catch (err) {
    console.error("Google Jobs search error:", err);
    return [];
  }
}

// ─── Orchestrate Search Across All Sources ───
export async function runSearch(
  query: string,
  sources: string[] = ["linkedin", "indeed", "computrabajo", "bumeran", "google_jobs"]
): Promise<JobResult[]> {
  const allJobs: JobResult[] = [];

  const searchPromises: Promise<JobResult[]>[] = [];

  if (sources.includes("linkedin")) searchPromises.push(searchLinkedIn(query));
  if (sources.includes("indeed")) searchPromises.push(searchIndeed(query));
  if (sources.includes("computrabajo")) searchPromises.push(searchComputrabajo(query));
  if (sources.includes("bumeran")) searchPromises.push(searchBumeran(query));
  if (sources.includes("google_jobs")) searchPromises.push(searchGoogleJobs(query));

  const results = await Promise.allSettled(searchPromises);

  for (const result of results) {
    if (result.status === "fulfilled") {
      allJobs.push(...result.value);
    }
  }

  // Deduplicate by title+company
  const seen = new Set<string>();
  const unique = allJobs.filter(j => {
    const key = `${j.title.toLowerCase()}-${j.company.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return unique;
}
