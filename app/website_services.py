"""Website service catalogue and the allowlist shared by contact and admin."""

WEBSITE_SERVICES = (
    ("business", "Business websites", "Responsive sites that explain what your business does and help visitors get in touch.", "▤"),
    ("portfolio", "Personal portfolios", "A home for your work, experience and résumé.", "▣"),
    ("ecommerce", "E-commerce websites", "Storefronts and commerce workflows scoped around your products and integrations.", "◇"),
    ("custom_web_app", "Custom web applications", "Dashboards, portals and tools that connect to your existing systems.", "⌘"),
    ("redesign", "Website redesign", "Improve an existing site’s layout, accessibility and mobile experience.", "↻"),
    ("hosting", "Hosting and deployment", "Plan domain setup, deployment and any ongoing maintenance you need.", "↑"),
    ("api_automation", "APIs & automation", "Connect systems and automate repetitive work.", "⌁"),
)

V5_SERVICES = (
    ("business", "Business websites", "First impressions matter.", "business"),
    ("portfolio", "Portfolios", "Show your best work.", "portfolio"),
    ("ecommerce", "E-commerce", "Make checkout the easy part.", "ecommerce"),
    ("redesign", "Redesigns", "Goodbye, 2012.", "redesign"),
    ("custom_web_app", "Web apps", "Ship it.", "custom_web_app"),
    ("api_automation", "APIs & automation", "Less copy-paste.", "api_automation"),
    ("hosting", "Hosting & deployment", "Live, fast, reliable.", "hosting"),
)

PROJECT_TYPES = {key: title for key, title, _, _ in WEBSITE_SERVICES} | {"other": "Something else"}
INQUIRY_STATUSES = {
    "new": "New",
    "contacted": "Contacted",
    "proposal_sent": "Proposal Sent",
    "in_progress": "In Progress",
    "completed": "Completed",
    "closed": "Closed",
}
PROJECT_ALIASES = {"web-apps": "", "backend-apis": "custom_web_app", "automation": "custom_web_app"}

TIMELINES = {
    "flexible": "Flexible",
    "two_weeks": "Within 2 weeks",
    "one_month": "Within 1 month",
    "three_months": "Within 3 months",
}

PROOF_PROJECTS = (
    ("printeze", "Founder project · document-to-print workflow"),
    ("personal-portfolio-website", "Personal build · website and CMS"),
    ("zaratech-insights", "Public source · publishing platform"),
)
