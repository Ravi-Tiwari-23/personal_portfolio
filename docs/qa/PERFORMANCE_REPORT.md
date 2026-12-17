# Performance report

Production HTTPS sampling from a single workstation returned a homepage TTFB of 4.75 seconds on the custom domain and 6.70 seconds on the alternate domain. These single requests include network and deployment effects; serverless cold start was not isolated. The 12 case study GETs later measured about 1.27–1.39 seconds TTFB.

| Production resource | Response bytes |
| --- | ---: |
| Homepage HTML | 47,881 |
| Public stylesheet | 52,637 |
| Playground script | 15,660 |
| Space Grotesk font | 136,676 |

These response sizes are from the probes and do not represent the total browser transfer. The font and server response time are useful optimization candidates. The public template context also loads a published project map on routes that do not use it. Profile actual database query counts before changing it. Preserve the carousel and background motion when benchmarking.

No INP field data was available. Before/after production measurements are unavailable because the audit did not deploy changes. Lighthouse laboratory results are recorded below when the run completes.

## Lighthouse lab

One simulated mobile run against the live homepage (Lighthouse 12.8.2, `lighthouse-production.json`).

| Metric | Result |
| --- | ---: |
| Performance / Accessibility / Best practices / SEO | 59 / 96 / 100 / 100 |
| LCP | 2.275 s |
| FCP | 1.776 s |
| CLS | 0 |
| TBT | 8,340 ms |
| Lighthouse server response | 323 ms |
| Requests / transfer | 8 / 100,210 bytes |
| JavaScript boot-up estimate | 332 ms |

A 7,105 ms task was unattributed in the trace. The trace also flagged render-blocking resources and the dependency tree. Run multiple comparable samples before attributing the result to the site code or Vercel. The local context optimization skips one otherwise redundant published-project lookup outside Home and About; no timing improvement is claimed. A separate local Lighthouse accessibility-only run on isolated skills data passed the marquee ARIA audit. Its overall score is not comparable with the production homepage because the content differs.
