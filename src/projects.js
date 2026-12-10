export const PROJECTS = {
  zerofila: {
    name: "ZeroFila",
    role: "Founding engineer",
    dates: "May 2026 to now",
    link: ["zerofila.app.br", "https://zerofila.app.br"],
    summary:
      "Small stores take orders by WhatsApp. Customers type or send audio, an LLM agent builds the cart, and the store runs everything from a web panel in real time.",
    points: [
      "The model only interprets the message. Every rule is checked in code, no tool can change a price, and checkout creates the order only when the customer confirms.",
      "No message is lost. Each one is saved in a Postgres inbox before the webhook answers; workers take a lease per customer, a 2-second debounce joins messages sent in a row into one agent turn, and replies leave through an outbox with retries.",
      "Voice notes are transcribed with OpenAI and handled like typed text.",
      "A reminder for abandoned carts, one message inside the 24-hour window: about 1 in 5 reminded carts became orders.",
      "Store panel in htmx with SSE: the order queue, status changes that message the customer, taking a chat over from the bot, stock, hours, FAQ and printed order slips.",
      "Every turn traced in Langfuse with cost and latency, without personal data. Oracle Cloud ARM, Postgres on its own machine, Cloudflare Tunnel, WAL archiving and nightly backups to R2 with pgBackRest.",
    ],
    stack:
      "TypeScript, Node.js, Hono, htmx, Drizzle, PostgreSQL, C#, Langfuse, Sentry",
  },
  solaris: {
    name: "Solaris",
    role: "Software engineer",
    dates: "Sep 2024 to Aug 2026",
    summary:
      "Software for ABA therapy clinics, in autism care. I built the whole product with the founding clients, from the first version to production.",
    points: [
      'A therapist assistant that answers questions like "how is this patient doing on manding?" and drafts treatment plan updates. It reads data through an MCP server that enforces each clinic’s row-level security, and every tool call is logged for audit.',
      "Search over clinical protocols and about 30k session records, combining pgvector, Postgres full-text search and filters by patient, program and date.",
      "Scheduling for therapists and patients with WhatsApp reminders; families confirm or cancel by replying.",
      "Progress reports on SQL views, used by clinics in meetings with families and insurance plans.",
      "Ran on AWS (ECS, RDS Postgres, S3) with GitHub Actions, Langfuse and Sentry.",
    ],
    stack:
      "Next.js, React, Zustand, Tailwind CSS, TypeScript, Zod, NestJS, PostgreSQL, Drizzle",
  },
  passagensbr: {
    name: "PassagensBR",
    role: "Backend engineer",
    dates: "Jun 2022 to Aug 2024",
    summary: "A marketplace for intercity bus tickets.",
    points: [
      "Integrated the booking and seat APIs of more than 30 bus companies, plus their webhooks for cancellations and seat changes.",
      'Fuzzy matching for city and stop names with pg_trgm and unaccent, so "sao paulo" and "florianopolis" still find the right place.',
      "Search asks every operator in parallel, each with its own timeout. With Redis caching by route and date, p95 went from about 3s to around 500ms.",
      "Ticket emails and WhatsApp messages sent by BullMQ workers on Redis, with retries.",
    ],
    stack:
      "Node.js, React, TypeScript, PostgreSQL, Redis, BullMQ, Docker, Sentry",
  },
  solo: {
    name: "Solo Propaganda",
    role: "Full stack developer",
    dates: "Mar 2020 to May 2022",
    summary:
      "A martech agency. Most of my time went to GoMc, an internal social network for McDonald’s employees in Latin America.",
    points: [
      "Real-time polls inside posts: votes update over WebSockets for everyone viewing the post, counts are kept in Redis, and a unique index in MongoDB makes sure each person votes once.",
      "Helped build the component library shared by the web and mobile apps.",
      "For other clients: campaign sites and email marketing, from writing the email to audience targeting and scheduled delivery.",
    ],
    stack:
      "React, Next.js, React Native, Express.js, WebSockets, MongoDB, Redis",
  },
  oss: {
    name: "Built in the open",
    role: "Open source",
    dates: "On GitHub",
    links: [
      [
        "github.com/douglasedward/real-estate",
        "https://github.com/douglasedward/real-estate",
      ],
      [
        "github.com/douglasedward/node-rtmp-hls",
        "https://github.com/douglasedward/node-rtmp-hls",
      ],
      [
        "github.com/douglasedward/dougtv",
        "https://github.com/douglasedward/dougtv",
      ],
    ],
    summary: "Things I build for fun.",
    points: [
      "real-estate, in TypeScript: A enterprise-grade real estate management application.",
      "node-rtmp-hls, in Node.js: An RTMP ingest server and live HLS packager. A publisher (OBS, FFmpeg) pushes H.264/AAC over RTMP; a browser plays it back over HLS.",
      "dougtv: Live streaming on an event spine, with ingest, a transcode ladder, chat fan-out and viewer analytics.",
    ],
    stack: "TypeScript, Go, Python, PostgreSQL",
  },
};

export const ORDER = ["zerofila", "solaris", "passagensbr", "solo", "oss"];
