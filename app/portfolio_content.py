"""Client-facing content curated from Ravi's public GitHub on 2026-11-29.

This is a reviewed snapshot, not a live API dependency. See docs/github-review.md
for evidence and the distinction between public source and profile-only projects.
"""

PROFILE_URL = "https://github.com/Ravi-Tiwari-23/Ravi-Tiwari-23#readme"
IMPORT_MARKER = "client_portfolio_review_2026_11_29"
VOICE_MARKER = "portfolio_playground_voice_v1"

CLIENT_PROFILE = {
    "site_title": "Ravi Kumar Tiwari | Developer, Builder & Bug Negotiator",
    "seo_description": "Hey, I’m Ravi. I build websites, apps and tools that make boring work disappear. Explore my projects, play in the dev lab, and tell me your next idea.",
    "professional_title": "Full-stack developer. Part-time bug negotiator.",
    "hero_statement": "I’m Ravi. I build websites, apps and tools that take boring jobs off your hands.",
    "about": "I like turning “wouldn’t it be cool if…” into something you can actually click. I’m Ravi Kumar Tiwari, a full-stack developer studying Computer Science at SRM University Delhi-NCR (2023–2027). I’ve worked on backends at GenVilla and built things for publishing, printing, dashboards and document processing. Usually with Python, JavaScript and an unreasonable number of browser tabs.",
    "current_focus": "Currently building with Django, React, Next.js and Node.js. Also learning better ways to test, deploy and avoid explaining bugs with “works on my machine.”",
    "availability": "Open for interesting projects"
}

SERVICES = [
    {
        "id": "web-apps",
        "number": "01",
        "mark": "↗",
        "prompt": "My website needs adult supervision.",
        "title": "Make a good first click.",
        "description": "Responsive, accessible websites and web apps with clear content, useful interfaces and reliable contact flows.",
        "deliverables": "Websites · Customer portals · Web apps",
        "subject": "I need a website or web application",
        "cta": "Talk about a website",
        "projects": [("personal-portfolio-website", "This portfolio"), ("zaratech-insights", "ZaraTech Insights")]
    },
    {
        "id": "backend-apis",
        "number": "02",
        "mark": "{ }",
        "prompt": "My API has entered its villain era.",
        "title": "Let’s get the bits talking.",
        "description": "Application endpoints, databases, authentication and integrations. Clear contracts between the screen and the things behind it.",
        "deliverables": "APIs · Databases · Integrations",
        "subject": "I need a backend or API integration",
        "cta": "Talk about an API",
        "projects": [("campustrack", "CampusTrack"), ("connectra", "Connectra")]
    },
    {
        "id": "automation",
        "number": "03",
        "mark": "[ ]",
        "prompt": "Please save me from copy-paste.",
        "title": "That could probably be a button.",
        "description": "Document processing and repetitive-task automation. Turn a fragile sequence of manual steps into a workflow you can follow.",
        "deliverables": "Automation · Dashboards · Document tools",
        "subject": "I want to automate a business workflow",
        "cta": "Talk about automation",
        "projects": [("bookloom", "Bookloom"), ("printeze", "PrintEze")]
    },
    {
        "id": "product-build",
        "number": "04",
        "mark": ">_",
        "prompt": "I’ve got an idea and too many browser tabs.",
        "title": "Let’s get it out of your notes app.",
        "description": "Dashboards, accounts, interfaces and connected workflows. Start with the useful first version, then learn from the people using it.",
        "deliverables": "MVPs · Full-stack apps · Deployment",
        "subject": "I want to build a startup product or MVP",
        "cta": "Talk about an app",
        "projects": [("printeze", "PrintEze"), ("connectra", "Connectra")]
    }
]

DELIVERY_STEPS = [
    [
        "01",
        "You explain the chaos.",
        "Tell me what’s annoying, who it affects, and what “better” looks like. Rough sketches welcome.",
        "An idea we both understand."
    ],
    [
        "02",
        "We pick the useful bits.",
        "We agree on the first version, the timeline and the cost. The kitchen sink can wait.",
        "A plan with fewer surprises."
    ],
    [
        "03",
        "I build. You poke it.",
        "You get working things to try, not a mysterious “almost done” message every Friday.",
        "Progress you can actually click."
    ],
    [
        "04",
        "Hello, internet.",
        "We launch, go through the setup and plan what comes next. You get the keys.",
        "Working software. A proper handover."
    ]
]

FAQS = [
    [
        "Can we start small?",
        "Please do. One useful website, dashboard or app feature is a great start. We can add the spaceship after the first version works."
    ],
    [
        "Do I need a technical brief?",
        "Nope. Tell me what you want to make easier. A rough idea, a link, or “this spreadsheet is ruining my mornings” will do."
    ],
    [
        "What about budget and timing?",
        "We work that out after a look at the scope. I’d rather give you a useful estimate than pull a number out of a developer hat."
    ],
    [
        "Can you fix my existing app?",
        "If it fits my stack, yes. Show me the app and the annoying bit. I’ll look under the hood before promising a rescue mission."
    ]
]

# Private-source products below are described only to the depth of their public
# profile overview; no deployment, customer, revenue or performance claims.
REVIEWED_PROJECTS = [
    {
        "slug": "bookloom", "title": "Bookloom", "category": "Document automation", "role": "Developer", "featured": True,
        "short_description": "A local PDF-to-book workspace with OCR, editorial review and validation before a formatted A4 export.",
        "description": "Bookloom brings document extraction, review and book production into one local workflow. It handles native, scanned and mixed PDFs, with English and Hindi OCR when the relevant language packs are installed. The source document remains authoritative throughout review and rendering.",
        "problem": "Turning a PDF into a consistent reading edition involves more than changing fonts. OCR errors, missing text, misplaced figures and broken pagination can make the output unreliable.",
        "solution": "A source-first pipeline extracts the document, groups review findings, requires document-level approval and checks the finished PDF before making the production output available.",
        "features": "Native, scanned and mixed PDF extraction\nEnglish and Hindi OCR support\nSource and reference comparison\nOne document-level editorial approval\nA4 book rendering with linked contents\nText, image and layout validation",
        "architecture": "A Streamlit interface coordinates extraction, semantic modeling, comparison, approval and rendering. PyMuPDF, Tesseract, WeasyPrint and pypdf support the document pipeline. Local job directories and caches keep the source files separate from generated editions.",
        "process": "The repository separates analysis, approval and production, and includes tests for extraction, source authority, approval invalidation, rendering and output integrity.",
        "results": "Demonstrates an end-to-end document workflow with human review and quality gates. It is a local application; OCR accuracy depends on the source material and editorial review remains part of the process.",
        "technologies": [("Python", "Languages"), ("Streamlit", "Frontend"), ("PyMuPDF", "Document processing"), ("Tesseract OCR", "Document processing"), ("WeasyPrint", "Document processing"), ("pytest", "Testing")],
        "github_url": "https://github.com/Ravi-Tiwari-23/Book-formatter", "live_url": "",
        "notes": {"status": "Public source · Local application", "benefit": "For document and publishing workflows", "source_url": "https://github.com/Ravi-Tiwari-23/Book-formatter#readme", "source_label": "Repository documentation", "kind": "book", "nodes": ["Source PDF", "Review & approve", "A4 edition"], "caption": "From source document to reading edition"},
    },
    {
        "slug": "printeze", "title": "Printeze", "category": "Campus printing SaaS", "role": "Developer", "featured": True,
        "short_description": "A campus printing product connecting QR uploads, print-job workflows and shop dashboards.",
        "description": "Printeze brings student document submissions and print-shop work into one product workflow. The public project overview describes QR-based uploads, anonymous submissions, reporting and privacy-conscious document handling.",
        "problem": "A print workflow needs a clear path from document submission to a shop’s job queue, while keeping handling and visibility understandable.",
        "solution": "The product connects QR entry points and uploads with shop dashboards and print-job tracking.",
        "features": "QR-based document uploads\nAnonymous submissions\nShop dashboards\nPrint-job workflows\nReporting\nPrivacy-conscious document handling",
        "architecture": "The public overview lists Django and PostgreSQL, with AWS EC2, Gunicorn and Nginx for the hosting stack. Implementation details beyond that overview are not publicly listed.",
        "process": "Presented as a product workflow in my public GitHub profile. The source repository is not publicly listed.",
        "results": "An example of operational product development that connects document submissions, shop visibility, reporting and a print-job queue.",
        "technologies": [("Django", "Backend"), ("PostgreSQL", "Database"), ("AWS EC2", "Cloud"), ("Gunicorn", "Deployment"), ("Nginx", "Deployment")],
        "github_url": "", "live_url": "",
        "notes": {"status": "Product overview", "benefit": "For service businesses with job queues", "source_url": PROFILE_URL, "source_label": "Public project overview", "kind": "print", "nodes": ["QR upload", "Shop queue", "Print job"], "caption": "One connected printing workflow", "source_note": "Source repository not publicly listed. This case study is based on my public project overview."},
    },
    {
        "slug": "campustrack", "title": "CampusTrack", "category": "Dashboard & API", "role": "Developer", "featured": True,
        "short_description": "A React student dashboard backed by a validated Express API, MongoDB records and server-side search and filtering.",
        "description": "CampusTrack is a local educational student-management application with separate React and Express applications. It includes a searchable directory, record forms, dashboard summaries, API documentation, a Postman collection and automated test suites.",
        "problem": "A record-management interface needs accurate summaries and predictable searching, validation and pagination, rather than calculations based only on the visible page.",
        "solution": "The React dashboard uses an Express API with validated CRUD operations, stable server-side queries, MongoDB aggregation and clear loading, error and empty states.",
        "features": "Validated student create, read, update and delete\nUnique registration numbers\nSearch, filters and stable sorting\nServer-side pagination\nGlobal dashboard aggregation\n20-request Postman collection\nSeparate backend and frontend tests",
        "architecture": "React and Axios communicate with Express routes, validators and controllers. Mongoose connects to MongoDB. A shared error handler produces consistent API responses; dashboard totals use database aggregation.",
        "process": "The repository includes backend tests with temporary MongoDB, frontend tests with mocked service boundaries, and Newman checks for the Postman collection.",
        "results": "Demonstrates a complete dashboard-and-API workflow. This is an educational local demo without authentication or authorization, and is not presented as a production student-information system.",
        "technologies": [("React", "Frontend"), ("Node.js", "Backend"), ("Express", "Backend"), ("MongoDB", "Database"), ("Tailwind CSS", "Frontend"), ("Vitest", "Testing")],
        "github_url": "https://github.com/Ravi-Tiwari-23/campustrack-student-management", "live_url": "",
        "notes": {"status": "Public source · Educational demo", "benefit": "A record-management and reporting example", "source_url": "https://github.com/Ravi-Tiwari-23/campustrack-student-management#readme", "source_label": "Repository documentation", "kind": "dashboard", "nodes": ["React dashboard", "Express API", "MongoDB"], "caption": "Interface, API and data working together", "source_note": "Educational local demonstration. Authentication and authorization are outside this project’s scope."},
    },
    {
        "slug": "genvilla-in", "title": "GenVilla / Your Home", "category": "Property technology", "role": "Developer", "featured": True,
        "short_description": "A property and financial-planning interface built with Next.js, React, charts and structured forms.",
        "description": "GenVilla / Your Home presents property exploration and financial decision-support workflows. The current estate_v2 repository uses Next.js and React, with form validation, React Query and Recharts. A public demonstration is available.",
        "problem": "Property decisions bring together financial inputs and comparisons that need a clear, usable interface.",
        "solution": "A web application organizes planning tools and visual information into a focused property-finance experience.",
        "features": "Property financial-planning interface\nReact-based application views\nStructured forms and validation\nChart-based presentation\nPublic demonstration",
        "architecture": "Next.js and React provide the application layer. React Hook Form and Zod support structured forms, React Query handles server-state workflows, and Recharts supports data visualization.",
        "process": "The current stack is documented by the public estate_v2 package manifest. The public demonstration was reachable during the portfolio review.",
        "results": "Demonstrates how a domain-specific product can organize property planning and financial information into usable application workflows.",
        "technologies": [("Next.js", "Frontend"), ("React", "Frontend"), ("JavaScript", "Languages"), ("Tailwind CSS", "Frontend"), ("Recharts", "Data visualization")],
        "github_url": "https://github.com/Ravi-Tiwari-23/estate_v2", "live_url": "https://your-home-flame.vercel.app",
        "notes": {"status": "Public source · Live demo", "benefit": "For products that make complex choices clearer", "source_url": "https://github.com/Ravi-Tiwari-23/estate_v2", "source_label": "Source repository", "kind": "property", "nodes": ["Explore", "Compare", "Plan"], "caption": "A clearer path through property decisions"},
    },
    {
        "slug": "connectra", "title": "Connectra", "category": "CRM & automation", "role": "Developer", "featured": True,
        "short_description": "A CRM and email-automation product in development, bringing workspaces, roles, campaigns and outreach workflows together.",
        "description": "Connectra explores multi-workspace CRM and email automation. My public overview describes roles, campaign workflows, backend APIs, queue architecture and Gmail OAuth integration work.",
        "problem": "Outreach workflows involve more than sending a message: teams also need workspace boundaries, roles, campaign context and a backend that can coordinate work.",
        "solution": "A product architecture that brings workspace-based outreach, campaigns and integration work into a coordinated CRM workflow.",
        "features": "Multi-workspace outreach\nRoles and campaign workflows\nBackend APIs\nQueue architecture\nGmail OAuth integration work",
        "architecture": "The public overview lists Next.js, Django REST Framework, PostgreSQL and the Gmail API. The product is in development; completion and production delivery of individual integrations are not claimed.",
        "process": "An ongoing product build, described in my public GitHub profile. Its source repository is not publicly listed.",
        "results": "Demonstrates the product problems I am working on across team workflows, backend APIs and third-party integration. This is an in-development overview rather than a shipped customer case study.",
        "technologies": [("Next.js", "Frontend"), ("Django REST Framework", "Backend"), ("PostgreSQL", "Database"), ("Gmail API", "Integrations")],
        "github_url": "", "live_url": "",
        "notes": {"status": "In development", "benefit": "For teams coordinating outreach", "source_url": PROFILE_URL, "source_label": "Public project overview", "kind": "crm", "nodes": ["Workspace", "Campaign", "Outreach"], "caption": "Connecting teams, contacts and campaigns", "source_note": "In development. Source repository not publicly listed; features describe the public product overview."},
    },
    {
        "slug": "zaratech-insights", "title": "ZaraTech Insights", "category": "Content platform", "role": "Developer", "featured": True,
        "short_description": "A Django publishing platform with authentication, OTP, comments, saved posts and an editorial dashboard.",
        "description": "ZaraTech Insights is a technology publication with editorial and reader workflows. Its current README documents a Django application backed by MongoDB, Cloudinary media and Resend transactional email.",
        "problem": "A publication needs both a reader experience and a manageable editorial workflow, with user accounts, interaction and media handling connected to the content.",
        "solution": "A Django content application that brings authentication, publishing, reader interactions and an editorial dashboard into the same platform.",
        "features": "Authentication and OTP workflows\nComments and saved posts\nEditorial dashboard\nCloudinary media handling\nTransactional email integration\nRead-only posts API requiring an API key",
        "architecture": "Django uses django-mongodb-backend for MongoDB storage, Cloudinary for uploaded media, Resend for transactional email and WhiteNoise for static assets. The repository documents the Vercel Python runtime as its deployment target.",
        "process": "The current repository documents isolated content seeding and application checks and tests. The implementation is presented through its public code; a live deployment was not verified in this review.",
        "results": "Demonstrates a full publishing workflow with reader accounts, editorial administration and integrations. The source code is available to inspect.",
        "technologies": [("Django", "Backend"), ("Python", "Languages"), ("MongoDB", "Database"), ("Cloudinary", "Cloud"), ("Resend", "Integrations")],
        "github_url": "https://github.com/Ravi-Tiwari-23/ZaraTech-blog_page", "live_url": "",
        "notes": {"status": "Public source", "benefit": "For businesses that publish and manage content", "source_url": "https://github.com/Ravi-Tiwari-23/ZaraTech-blog_page#readme", "source_label": "Repository documentation", "kind": "publish", "nodes": ["Write", "Manage", "Publish"], "caption": "Content workflows for editors and readers"},
    },
    {
        "slug": "falcon-eye", "title": "Falcon Eye", "category": "Geospatial analytics", "role": "Developer", "featured": False,
        "short_description": "A geospatial project covering area-of-interest management and satellite-imagery analysis.",
        "description": "Falcon Eye explores satellite analysis through vegetation, water and land-cover indices. The public overview lists area-of-interest management and a web stack connected to geospatial storage and analysis tools.",
        "problem": "Satellite analysis needs a way to connect a chosen area with domain-specific indices and a usable web experience.",
        "solution": "A project that connects area management and geospatial data with satellite-analysis workflows.",
        "features": "Area-of-interest management\nSatellite-imagery analysis\nVegetation, water and land-cover indices",
        "architecture": "The public overview lists Next.js, Node.js, PostgreSQL, PostGIS and Google Earth Engine. Further implementation details are not publicly listed.",
        "process": "Presented in my public GitHub profile as geospatial product work. The source repository is not publicly listed.",
        "results": "An example of connecting a specialist data domain with application workflows, combining area management, geospatial storage and satellite-analysis tools.",
        "technologies": [("Next.js", "Frontend"), ("Node.js", "Backend"), ("PostgreSQL", "Database"), ("PostGIS", "Geospatial"), ("Google Earth Engine", "Geospatial")],
        "github_url": "", "live_url": "",
        "notes": {"status": "Product overview", "benefit": "For data-rich, domain-specific applications", "source_url": PROFILE_URL, "source_label": "Public project overview", "kind": "map", "nodes": ["Select area", "Analyze indices", "Explore data"], "caption": "From an area of interest to analysis", "source_note": "Source repository not publicly listed. This case study is based on my public project overview."},
    },
    {
        "slug": "printezy-shop", "title": "Printezy.shop", "category": "E-commerce", "role": "Developer", "featured": False,
        "short_description": "A custom-merchandise product in development, covering storefront, customization and order workflows.",
        "description": "Printezy.shop explores custom-merchandise commerce through catalog, storefront, customization, seller, cart, wishlist, order and administration workflows.",
        "problem": "A custom-merchandise experience needs to connect product choices and customization with the customer’s cart and the seller’s order workflow.",
        "solution": "An e-commerce product bringing customer-facing shopping and seller administration into one application structure.",
        "features": "Catalog and storefront\nProduct customization\nSeller workflows\nCart and wishlist\nOrder and administrative workflows",
        "architecture": "The public overview lists Next.js, TypeScript, FastAPI, PostgreSQL and Tailwind CSS. The product is in development; payment processing and production readiness are not asserted.",
        "process": "An ongoing product build described in my public GitHub profile. The source repository is not publicly listed.",
        "results": "Demonstrates the commerce workflows I am building across storefront, customization and order management. This is an in-development product overview.",
        "technologies": [("Next.js", "Frontend"), ("TypeScript", "Languages"), ("FastAPI", "Backend"), ("PostgreSQL", "Database"), ("Tailwind CSS", "Frontend")],
        "github_url": "", "live_url": "",
        "notes": {"status": "In development", "benefit": "For custom-product commerce", "source_url": PROFILE_URL, "source_label": "Public project overview", "kind": "shop", "nodes": ["Customize", "Add to cart", "Manage orders"], "caption": "From a custom design to an order workflow", "source_note": "In development. Source repository not publicly listed; features describe the public product overview."},
    },
]

PROJECT_VOICE = {
    "bookloom": {
        "teaser": "PDFs go in. A reading edition comes out. The formatting tantrum stays inside.",
        "aside": "Because moving page numbers by hand is not a hobby.",
        "filter": "automation"
    },
    "printeze": {
        "teaser": "Upload. Queue. Print. A campus printing plan beyond “WhatsApp me the file.”",
        "aside": "A little less chaos at the print shop.",
        "filter": "saas"
    },
    "campustrack": {
        "teaser": "Student records, search and charts. Minus the Excel treasure hunt.",
        "aside": "A local demo with a real dashboard-and-API workflow.",
        "filter": "web"
    },
    "genvilla-in": {
        "teaser": "Property decisions have enough plot twists. The numbers deserve a clearer screen.",
        "aside": "Property planning meets a usable web app.",
        "filter": "web"
    },
    "connectra": {
        "teaser": "Contacts, campaigns and follow-ups. Because “I’ll remember to email them” is a risky system.",
        "aside": "CRM and email automation. Still in the workshop.",
        "filter": "saas"
    },
    "zaratech-insights": {
        "teaser": "A home for tech stories, with comments, saved posts and a proper editor’s seat.",
        "aside": "Write it. Publish it. Argue politely in the comments.",
        "filter": "web"
    },
    "falcon-eye": {
        "teaser": "Satellite data, with somewhere to click. Space is cool; mystery dashboards are less cool.",
        "aside": "Areas, maps and satellite-analysis workflows.",
        "filter": "data"
    },
    "printezy-shop": {
        "teaser": "Pick it. Tweak it. Cart it. A custom-merch store in the making.",
        "aside": "Storefront, customization and orders. Currently baking.",
        "filter": "saas"
    }
}

PROJECT_NOTES = {project["slug"]: {**project["notes"], **PROJECT_VOICE.get(project["slug"], {})} for project in REVIEWED_PROJECTS}
PROJECT_NOTES["printeze"].update(
    status="Founder-built · Product website", source_url="https://printeze.in", source_label="Product website",
    source_note="Implementation scope supplied by Ravi in the 16 December 2026 PRD. Public product page reviewed; source repository not publicly listed. No customer counts or uptime guarantees are claimed.",
    caption="Customer submission to protected shop queue", nodes=["Scan & upload", "Shop queue", "Print & complete"],
    aside="QR uploads, protected queues and document lifecycle handling. Built as a founder-led product, not a file-sharing shortcut.",
)
PROJECT_NOTES["zaratech-insights"]["source_note"] = "This case describes the reviewed ZaraTech repository. Its naming relationship with earlier publishing entries is pending confirmation. The older deployment is not advertised as a working demo."
PROJECT_NOTES["blog-genvilla"] = {"status": "Earlier publishing project · Archive", "source_note": "Retained as an earlier record. Its relationship with ZaraTech Insights is pending confirmation; do not count overlapping work as separate achievements.", "kind": "publish", "nodes": ["Content", "Publishing", "Reader"], "caption": "An earlier publishing workflow"}
PROJECT_NOTES["personal-portfolio-website"] = {"status": "This website · Flask application", "kind": "build", "nodes": ["CMS", "Case study", "Inquiry"], "caption": "One application, from publishing to conversation"}
PROJECT_NOTES["zara-ai-desktop-assistant"] = {"status": "Voice-command project", "source_note": "Functionality supplied in Ravi’s PRD. A voice-command assistant; not a claim of a generative AI system.", "kind": "build", "nodes": ["Microphone", "Command", "Response"], "caption": "Voice input to an application action"}


def refresh_portfolio_voice():
    """Apply the requested copy edit once; later profile edits stay in the CMS."""
    from .extensions import db
    from .models import SiteSetting
    if any(db.session.get(SiteSetting, key) for key in ("ravi_exe_prd_2026_12_16_v2", "ravi_exe_prd_2026_12_16_v2_1")):
        return 0
    if db.session.get(SiteSetting, VOICE_MARKER):
        return 0
    for key, value in CLIENT_PROFILE.items():
        SiteSetting.set(key, value)
    SiteSetting.set(VOICE_MARKER, "1")
    db.session.commit()
    return len(CLIENT_PROFILE)


def import_client_portfolio():
    """Apply this reviewed edition once, preserving later CMS edits and drafts."""
    from .extensions import db
    from .models import Project, SiteSetting, Skill, Technology

    if any(db.session.get(SiteSetting, key) for key in ("ravi_exe_prd_2026_12_16_v2", "ravi_exe_prd_2026_12_16_v2_1")):
        return 0

    if db.session.get(SiteSetting, IMPORT_MARKER):
        return 0
    # Only the original sample collection is demoted. Unrelated projects and
    # private drafts retain their visibility and featured settings.
    for slug in ("zara-ai-desktop-assistant", "blog-genvilla", "instagram-clone", "personal-portfolio-website"):
        old = Project.query.filter_by(slug=slug).first()
        if old:
            old.featured = False
            old.display_order = max(old.display_order, 20)
            if slug == "zara-ai-desktop-assistant" and old.github_url == "https://github.com/Ravi-Tiwari-23/Zara-Ai-Voice-Assistant":
                old.github_url = ""
    for order, content in enumerate(REVIEWED_PROJECTS, 1):
        project = Project.query.filter_by(slug=content["slug"]).first()
        if project is None:
            project = Project(slug=content["slug"])
            db.session.add(project)
        for key, value in content.items():
            if key not in {"slug", "technologies", "notes"}:
                setattr(project, key, value)
        project.year = "2026"
        project.published = True
        project.display_order = order
        technologies = []
        for name, category in content["technologies"]:
            technology = Technology.query.filter(db.func.lower(Technology.name) == name.lower()).first()
            if technology is None:
                technology = Technology(name=name, category=category)
                db.session.add(technology)
            technologies.append(technology)
        project.technologies = technologies

    for key, value in CLIENT_PROFILE.items():
        SiteSetting.set(key, value)
    # Add demonstrated technologies without replacing, reactivating or
    # reordering any of the skills already managed by the owner.
    additions = [
        ("React", "react", "Frontend", "Component-based dashboards and application interfaces.", "Re", "#61DAFB"),
        ("Next.js", "nextjs", "Frontend", "Full-stack React application structure and product interfaces.", "Nx", "#939B8A"),
        ("Node.js / Express", "nodejs-express", "Backend", "Validated APIs, request handling and backend application workflows.", "JS", "#6FA45C"),
        ("PostgreSQL", "postgresql", "Database", "Relational data modeling for web applications and SaaS workflows.", "Pg", "#638BAD"),
        ("AWS & deployment", "aws-deployment", "Cloud", "AWS cloud foundations and application delivery with EC2, Gunicorn and Nginx.", "☁", "#D69246"),
        ("Testing", "testing", "Quality", "Automated checks across Python applications, APIs and React workflows.", "✓", "#6FA45C"),
    ]
    max_order = db.session.query(db.func.max(Skill.display_order)).scalar() or 0
    for offset, (name, slug, category, description, mark, accent) in enumerate(additions, 1):
        existing = Skill.query.filter((db.func.lower(Skill.name) == name.lower()) | (Skill.slug == slug)).first()
        if existing is None:
            db.session.add(Skill(name=name, slug=slug, category=category, description=description, icon_type="emoji", emoji=mark, accent_color=accent, display_order=max_order + offset, is_active=True))
    SiteSetting.set(IMPORT_MARKER, "1")
    db.session.commit()
    return len(REVIEWED_PROJECTS)
