# Resume

Every version is kept in its own folder (`v2`, `v3`, ...) with its source and PDF.
The website always serves the newest one from `public/resumes/Viraj-Nalbalwar-Resume.pdf`.

To make a new version, copy the newest folder, edit its `main.tex`, then build:

```bash
cp -r resume/v8 resume/v9
```

```bash
resume/build.sh
```

The build picks the highest version, refuses anything longer than one page, and
updates the website's copy. Commit and push to publish it. Needs `pdflatex`, `pdfinfo` and the `fontawesome5`
LaTeX package (on Arch: `texlive-fontsextra`).

| Version | What changed |
| --- | --- |
| v2 | Projects: Thermal scheduler, CloudInfraLab, SteganoSafe. The zip is the original upload. |
| v3 | Projects: Huddle, Thermal scheduler, GPU recovery. Adds the HiPC 2026 paper, RHCSA, grouped skills and a portfolio link. |
| v4 | Order: Education, Experience, Projects, Skills, Publications. GPU project removed, shorter skills list in two lines, fuller experience bullets. |
| v5 | Adds CloudInfraLab as the third project. |
| v6 | Huddle dated Nov 2026 - Dec 2026. |
| v7 | HiPC 2026 paper marked as presented. |
| v8 | ISC 2026 paper marked as presented. |
