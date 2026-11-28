"""Client-facing content curated from Ravi's public GitHub on 2026-11-29.

This is a reviewed snapshot, not a live API dependency. See docs/github-review.md
for evidence and the distinction between public source and profile-only projects.
"""

PROFILE_URL = "https://github.com/Ravi-Tiwari-23/Ravi-Tiwari-23#readme"
IMPORT_MARKER = "client_portfolio_review_2026_11_29"

CLIENT_PROFILE = {
    "site_title": "Ravi Kumar Tiwari | Full-Stack Developer for Businesses & Startups",
    "seo_description": "Ravi Kumar Tiwari builds web applications, backend APIs, dashboards and workflow automation for businesses and startups. Explore projects and discuss your next build.",
    "professional_title": "Full-stack developer · Backend engineer",
    "hero_statement": "I build web applications, backend APIs and workflow tools for businesses and startups. From a useful first version to deployment, I turn your requirements into software you can use.",
    "about": "I’m Ravi Kumar Tiwari, a full-stack developer and B.Tech Computer Science student at SRM University Delhi-NCR, Sonipat (2023–2027). My work spans publishing platforms, document processing, student dashboards, property tools and SaaS workflows. As a Backend Developer Intern at GenVilla, I contributed to application and API development, data workflows and feature delivery. I bring a backend-first approach to connecting interfaces, data and the tasks people need to get done.",
    "current_focus": "I’m building with Python, Django, React, Next.js, Node.js and PostgreSQL, while strengthening testing, application security and cloud delivery. I’m interested in helping businesses improve their workflows and startups turn a focused product idea into a working first release.",
    "availability": "Open to business & startup projects",
}

SERVICES = [
    {"id": "web-apps", "number": "01", "mark": "</>", "title": "Websites & web apps", "description": "A clear digital presence or a custom application built around how your customers and team actually work.", "deliverables": "Business websites · Customer portals · MVPs", "subject": "I need a website or web application"},
    {"id": "backend-apis", "number": "02", "mark": "{ }", "title": "Backends & APIs", "description": "The logic behind your product: structured data, authentication, integrations and APIs that connect the pieces.", "deliverables": "Django / Node.js · Databases · Integrations", "subject": "I need a backend or API integration"},
    {"id": "automation", "number": "03", "mark": "↗", "title": "Tools & automation", "description": "Turn a repetitive process into a practical tool, with a review step wherever human judgment matters.", "deliverables": "Document workflows · Internal tools · Dashboards", "subject": "I want to automate a business workflow"},
    {"id": "product-build", "number": "04", "mark": "✳", "title": "Startup product builds", "description": "Start with the core workflow, ship a useful first version, and use real feedback to decide what comes next.", "deliverables": "Scope · Full-stack development · Deployment", "subject": "I want to build a startup product or MVP"},
]

DELIVERY_STEPS = [
    ("01", "Understand the problem", "We discuss who will use it, the workflow it needs to support, and what a useful result looks like.", "A focused project brief"),
    ("02", "Agree on the first build", "We define the features, technical approach, milestones and scope before development begins.", "A clear scope & plan"),
    ("03", "Build, test & review", "I connect the interface, API and data, then share progress so we can check the important workflows together.", "Working software to review"),
    ("04", "Launch & hand over", "We plan deployment, document the setup and agree on any next steps or ongoing work.", "Deployment & documentation"),
]

FAQS = [
    ("Can we start with a small project?", "Yes. A focused website, dashboard, API integration or first product workflow is a useful starting point. We agree on what belongs in the first version before expanding it."),
    ("What should I send you?", "Tell me what your business does, who will use the software, what is currently difficult, and your preferred timeline. An existing website or a rough sketch is helpful; a complete technical specification is not required."),
    ("How are pricing and timelines decided?", "After understanding the scope, integrations and deployment needs, we can agree on the deliverables, milestones and cost. The first conversation helps establish those requirements."),
    ("Can you work on an existing application?", "Yes, where it fits my stack. Share the current setup and the change you need. I’ll review the code and constraints before proposing the work."),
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

PROJECT_NOTES = {project["slug"]: project["notes"] for project in REVIEWED_PROJECTS}


def import_client_portfolio():
    """Apply this reviewed edition once, preserving later CMS edits and drafts."""
    from .extensions import db
    from .models import Project, SiteSetting, Skill, Technology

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
