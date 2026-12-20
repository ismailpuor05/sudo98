# Seed candidates not included yet

This file tracks projects that were considered for the first seed set but were
not added. Nothing here is a rejection of the project — each row needs a
verifiable fact before it can become a YAML file.

## Removed from the first plan: general tools

These six tools were in the draft plan but were removed when the seed policy
changed to **Iranian-first**:

| Candidate | Reason not included |
|---|---|
| btop | General-purpose system monitor; no verified Iranian connection. |
| Syncthing | General-purpose file sync tool; no verified Iranian connection. |
| VLC | General-purpose media player; no verified Iranian connection. |
| LibreOffice | General-purpose office suite; no verified Iranian connection. |
| Gitea | General-purpose git hosting; no verified Iranian connection. |
| Uptime Kuma | General-purpose monitoring tool; no verified Iranian connection. |

## Iranian / Persian candidates needing verification

| Candidate | Repo | What is missing |
|---|---|---|
| PersianTools | `https://github.com/ali-master/persian-tools` | npm package `persian-tools` exists (MIT), but the GitHub repository URL returned 404 on 2026-12-20. Need a working source repo before adding. |
| Moratab | `https://github.com/roshan-research/moratab` | Persian markdown editor with `pip install moratab`, but GitHub reports license `NOASSERTION`. Need a clear license before adding. |
| Dastkhat | `https://github.com/dastyar-io/dastkhat-font` | OFL-1.1 Persian/Latin font, but no verified package-manager install command; install instructions are manual font installation. |
| Sahel | `https://github.com/rastikerdar/sahel-font` | Persian font; no verified package-manager install command and license metadata is unclear. |
| RTLTMPro | `https://github.com/pnarimani/RTLTMPro` | Unity package; no simple copy-paste install command verified yet. |
| Web-Package-RTL | `https://github.com/4xmen/Web-Package-RTL` | RTL component package; the README only shows install-from-source instructions, no published package command verified. |
| DNSTT app | `https://github.com/dnstt-xyz/dnstt_xyz_app` | Client for restricted networks, but no verified install command or package source yet. |
| Matnbaz | `https://github.com/matnbaz/matnbaz` | Archived project; not suitable for an active catalog. |

If you can verify one of these, add its YAML using `docs/project-template.yml`.
