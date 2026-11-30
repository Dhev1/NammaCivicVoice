# Namma Civic Voice

**Your voice. Your city. Your change.**

Namma Civic Voice is a voice-first civic grievance reporting and
tracking prototype. It is designed to make it easier for residents to
report local problems, follow complaint progress, and help civic workers
and administrators monitor resolution.

The project focuses on a simple principle: **access to civic services
should not depend on a person's literacy level, preferred input method,
language, or ability.**

> **Project status:** Working prototype. The current application
> supports Tamil and English, browser-based speech recognition,
> complaint registration and tracking, worker status updates, an admin
> overview, and approximate map visualization. Accessibility
> enhancements listed as planned below are a roadmap, not claims about
> features already implemented.

## Contents

-   [Problem statement](#problem-statement)
-   [Objectives](#objectives)
-   [Current features](#current-features)
-   [Technology stack](#technology-stack)
-   [System architecture](#system-architecture)
-   [Application workflow](#application-workflow)
-   [API routes used by the frontend](#api-routes-used-by-the-frontend)
-   [Run locally with Docker Compose](#run-locally-with-docker-compose)
-   [Accessibility and inclusion
    roadmap](#accessibility-and-inclusion-roadmap)
-   [Known limitations](#known-limitations)
-   [Future enhancements](#future-enhancements)
-   [Security and responsible use](#security-and-responsible-use)
-   [Contributing](#contributing)

## Problem statement

Residents may struggle to report civic issues when government processes
require long written forms, unfamiliar terminology, or repeated visits
to offices. These barriers can be especially difficult for people with
low literacy, older residents, people with visual, hearing, speech,
motor or cognitive disabilities, and people who are more comfortable
communicating in a local language.

Namma Civic Voice explores a more approachable digital channel:
residents can describe a problem in their own words, submit its location
using a nearby landmark, receive a reference ID, and check progress. A
worker-facing view supports status updates, while an administration view
provides a high-level picture of complaints.

## Objectives

1.  Make civic grievance reporting simpler and more approachable.
2.  Support voice and text input so users are not forced into one
    interaction method.
3.  Support Tamil and English in the current prototype.
4.  Provide a complaint reference ID and a way to check progress.
5.  Record worker updates and expose complaint statistics.
6.  Explore inclusive interaction patterns for residents with different
    abilities and literacy levels.

## Current features

### Citizen experience

-   Tamil and English language selection.
-   Browser speech recognition for entering a complaint by voice.
-   Text entry as an alternative to speaking.
-   Complaint categories: Road, Garbage, Water Supply, Streetlight,
    Drainage and Other.
-   Manual entry of duration and a nearby landmark.
-   Review/confirmation before complaint submission.
-   A generated complaint reference ID after successful registration.
-   Complaint tracking using the reference ID.
-   Complaint progress history, where updates are available.
-   Browser text-to-speech for listening to complaint status.

### Worker experience

-   View complaints available in the prototype.
-   Select a complaint and choose a workflow status.
-   Add an update by typing or using speech recognition.
-   Listen to an update using browser text-to-speech.
-   Confirm the update before submitting it.

### Administration experience

-   Total, pending and resolved complaint counts.
-   Complaint counts grouped by category and status.
-   Recent complaint list.
-   Map visualization using complaint landmarks.
-   Approximate landmark geocoding through OpenStreetMap Nominatim.

### Deployment

-   Docker Compose orchestration for the frontend, backend and
    PostgreSQL database.
-   Frontend production build served through Nginx.
-   Local demo URLs:
    -   Frontend: `http://localhost:5173`
    -   Backend: `http://localhost:8000`
    -   API documentation (if enabled by the backend):
        `http://localhost:8000/docs`

## Technology stack

  -----------------------------------------------------------------------
  Layer                               Technology
  ----------------------------------- -----------------------------------
  Frontend                            React, Vite, JavaScript

  UI icons                            Lucide React

  Maps                                Leaflet, React Leaflet,
                                      OpenStreetMap

  Voice input                         Browser Web Speech API
                                      (`SpeechRecognition` /
                                      `webkitSpeechRecognition`)

  Voice output                        Browser SpeechSynthesis API

  Backend                             Python, FastAPI

  Database                            PostgreSQL

  Containers                          Docker, Docker Compose

  Frontend web server                 Nginx

  Geocoding                           OpenStreetMap Nominatim
  -----------------------------------------------------------------------

## System architecture

``` mermaid
flowchart TD
    C[Citizen browser] --> F[React + Vite frontend]
    W[Worker browser] --> F
    A[Admin browser] --> F
    F -->|HTTP API requests| B[FastAPI backend]
    B --> D[(PostgreSQL database)]
    F -->|Landmark geocoding| N[OpenStreetMap Nominatim]
    F -->|Speech recognition and playback| S[Browser speech APIs]
    subgraph Docker Compose
      F
      B
      D
    end
```

The React application provides the citizen, worker and admin views. It
sends HTTP requests to the FastAPI backend. The backend persists and
retrieves complaint data from PostgreSQL. Browser speech APIs are used
for voice input and spoken feedback. The admin map uses landmark text to
request approximate coordinates from Nominatim.

## Application workflow

### 1. Register a complaint

1.  The resident chooses Tamil or English.
2.  The resident speaks a description or types it.
3.  The resident selects a category.
4.  The resident enters how long the issue has been occurring and a
    nearby landmark.
5.  The resident reviews and confirms the details.
6.  The backend stores the complaint and returns a reference ID.

### 2. Track a complaint

1.  The resident enters the reference ID.
2.  The frontend requests the complaint from the backend.
3.  The resident sees the current status and available progress history.
4.  The resident can use the listen option to hear a spoken status
    summary.

### 3. Update a complaint as a worker

1.  The worker opens the worker dashboard.
2.  The worker selects a complaint.
3.  The worker chooses a status and enters or speaks an update.
4.  The worker confirms and submits the update.
5.  The update is saved through the backend and can appear in complaint
    tracking.

### 4. Monitor complaints as an administrator

1.  The administrator opens the admin dashboard.
2.  The frontend retrieves summary statistics and recent complaints.
3.  The dashboard displays category and status counts.
4.  The map attempts to geocode recent complaint landmarks and displays
    approximate markers.

## API routes used by the frontend

The current frontend calls the following backend routes:

  -------------------------------------------------------------------------------------------------
  Method                  Route                                             Purpose
  ----------------------- ------------------------------------------------- -----------------------
  `POST`                  `/api/complaints`                                 Register a complaint

  `GET`                   `/api/complaints`                                 Retrieve complaints for
                                                                            the worker view

  `GET`                   `/api/complaints/{reference_id}`                  Retrieve a complaint
                                                                            for tracking

  `POST`                  `/api/workers/complaints/{reference_id}/update`   Submit a worker status
                                                                            update

  `GET`                   `/api/admin/dashboard`                            Retrieve administration
                                                                            statistics

  `GET`                   `/api/admin/recent-complaints`                    Retrieve recent
                                                                            complaints
  -------------------------------------------------------------------------------------------------

The backend's OpenAPI/Swagger page, when enabled, is available at
`http://localhost:8000/docs` while running locally.

## Run locally with Docker Compose

### Prerequisites

-   Windows, macOS or Linux.
-   Docker Desktop (or Docker Engine with the Compose plugin).
-   Git.
-   A modern browser. Chrome or Edge is recommended for testing browser
    speech recognition.

### 1. Clone the repository

``` bash
git clone https://github.com/Dhev1/NammaCivicVoice.git
cd NammaCivicVoice
```

### 2. Check local configuration

Review the repository's `.env.example` and `docker-compose.yml` files.
If the project requires local environment values, create a local `.env`
file using the example as a guide. Do not commit `.env` or real
credentials.

### 3. Build and start the services

``` bash
docker compose up --build
```

Wait until the PostgreSQL health check passes and the frontend and
backend containers are running.

### 4. Open the application

-   Frontend: `http://localhost:5173`
-   Backend: `http://localhost:8000`
-   API docs: `http://localhost:8000/docs` (if enabled)

### 5. Stop the services

Press `Ctrl+C` in the terminal running Compose, then run:

``` bash
docker compose down
```

To stop the services and also remove the Compose-managed database
volume, use `docker compose down -v`. **This deletes the local database
data**, so only use it when you intentionally want to reset the
database.

### Useful Docker commands

``` bash
# Show service/container status
docker compose ps

# Follow logs from all services
docker compose logs -f

# View backend logs
docker compose logs backend --tail 100

# View frontend logs
docker compose logs frontend --tail 100

# Rebuild and start after code changes
docker compose up --build
```

## Accessibility and inclusion roadmap

Accessibility is a core product goal. The following ideas are proposed
enhancements and should be implemented and tested before being described
as available features.

### A. For blind and low-vision residents

-   **Screen-reader support:** use semantic HTML, correctly associated
    labels, meaningful button names, landmarks, headings and accessible
    status announcements.
-   **Keyboard-only operation:** ensure every action can be reached and
    completed without a mouse; provide a clearly visible focus indicator
    and logical focus order.
-   **High-contrast mode:** provide a contrast option that meets WCAG
    contrast requirements; do not communicate status using colour alone.
-   **Text resizing:** support browser zoom and larger text without
    clipped content or horizontal scrolling.
-   **Audio guidance:** add an optional spoken guide that explains each
    step and reads form labels, validation errors, reference IDs and
    complaint status.
-   **Non-visual confirmation:** announce successful actions and errors
    to assistive technology using accessible live regions.
-   **Avoid map-only information:** provide a text list of locations and
    complaint details equivalent to information shown on the map.

### B. For people with low literacy or people who cannot comfortably read forms

-   **Picture-led navigation:** use familiar, clearly labelled
    illustrations for road damage, garbage, water supply, streetlights
    and drainage.
-   **One question at a time:** replace long forms with a guided
    conversation, such as "What happened?", "Where did it happen?" and
    "How long has it been happening?"
-   **Speak every prompt:** offer a "Listen to instructions" control for
    each step in the selected language.
-   **Voice-first, not voice-only:** let users speak, tap picture
    choices, select from short options, or type when possible.
-   **Read-back before submission:** read the captured complaint aloud
    and ask the resident to confirm, repeat or edit it.
-   **Simple words:** avoid technical terms, abbreviations and lengthy
    instructions.
-   **Assisted reporting:** provide a clearly marked assisted mode in
    which a trusted helper or service-centre operator can help enter a
    complaint, with the resident's consent.
-   **Visual progress:** show a small number of clear steps and indicate
    which step is complete.

### C. For deaf and hard-of-hearing residents

-   Keep every instruction and result available as text.
-   Provide visual recording states and clear on-screen feedback.
-   Do not make audio the only way to receive a confirmation or error.
-   Support typed complaint descriptions and typed worker updates.
-   If video assistance is introduced, provide captions and text
    alternatives.

### D. For people with speech or motor disabilities

-   Provide complete keyboard navigation and compatibility with switch
    controls and assistive input devices.
-   Use large touch targets with sufficient spacing.
-   Allow typing, selecting pictograms, or using supported assistive
    input instead of speaking.
-   Do not require holding a microphone button continuously.
-   Avoid short timeouts and allow users to pause and resume a guided
    form.
-   Provide a clear way to correct accidental selections.

### E. For older residents and people with cognitive disabilities

-   Use consistent page layouts, plain language and predictable
    navigation.
-   Keep the number of choices per step small.
-   Use large readable text and clear icons with text labels.
-   Provide a review screen before submission and a simple confirmation
    after submission.
-   Avoid unnecessary animations, flashing content and unexpected page
    changes.

### F. Inclusive service channels beyond the website

-   **IVR/telephone reporting:** let residents submit or track
    complaints using keypad choices and spoken prompts without needing a
    smartphone or internet browser.
-   **Public assisted kiosks:** provide accessible touchscreens and
    optional headphones in libraries, ward offices and community
    centres.
-   **Community help desks:** enable trained staff to enter a complaint
    on behalf of a resident while recording consent and the source of
    the report.
-   **SMS/WhatsApp notifications:** offer opt-in status updates through
    channels residents already use, with privacy safeguards.
-   **Multiple local languages:** add language packs and test speech
    recognition and spoken output with native speakers before rollout.

### Accessibility implementation priorities

A practical implementation order is:

1.  **Foundation:** semantic HTML, labels, keyboard navigation, visible
    focus, contrast, text resizing and accessible error/success
    announcements.
2.  **Guided low-literacy mode:** one prompt per screen, pictogram
    choices, spoken instructions and read-back confirmation.
3.  **Assistive technology testing:** test with NVDA or VoiceOver,
    keyboard-only navigation, browser zoom and mobile screen readers.
4.  **Alternative channels:** evaluate IVR, assisted kiosks and
    community help-desk workflows.
5.  **User testing:** involve people with disabilities, older residents
    and people with different literacy levels; compensate participants
    and incorporate their feedback.

Use WCAG 2.2 AA as a target for web accessibility, and validate with
both automated checks and real users. Automated tools alone cannot
establish that an application is accessible.

## Known limitations

-   The current prototype's language selector exposes Tamil and English
    only.
-   Speech recognition depends on browser support, microphone
    permission, device configuration and network/browser speech-service
    availability. A text-entry fallback is available.
-   Browser speech output depends on voices installed or exposed by the
    browser and operating system.
-   The current location workflow asks the resident to enter a nearby
    landmark manually; it does not capture verified GPS coordinates.
-   Map markers are approximate geocoding results from landmark text,
    not verified citizen locations.
-   The current worker and admin views are demonstration interfaces.
    They should not be treated as secure production portals without
    authentication, authorization and audit controls.
-   The current prototype does not establish a production-grade
    identity, privacy, retention, moderation or service-level workflow.
-   The accessibility roadmap above is proposed work; the current
    prototype has not been certified against WCAG.

## Future enhancements

1.  Complete WCAG 2.2 AA-oriented accessibility improvements and conduct
    assistive-technology testing.
2.  Add a guided, pictogram-based low-literacy reporting flow.
3.  Add optional spoken instructions and spoken confirmation for every
    citizen workflow step.
4.  Add more Indian languages after validating speech recognition
    quality with native speakers.
5.  Evaluate a dedicated speech service for more reliable
    regional-language recognition, with clear consent and privacy
    controls.
6.  Add secure citizen, worker and administrator authentication with
    role-based access control.
7.  Add genuine complaint assignment, department routing, escalation
    rules and service-level tracking.
8.  Add opt-in SMS/WhatsApp notifications and an IVR/telephone channel.
9.  Add duplicate-complaint assistance while preserving the ability to
    report distinct issues at the same location.
10. Add offline draft storage with explicit user consent and safe
    synchronization when connectivity returns.
11. Add privacy-aware analytics, retention policies, audit logs and
    operational monitoring.

## Security and responsible use

-   Never commit `.env` files, passwords, API keys, access tokens or
    private data.
-   Keep real deployment secrets in an approved secret manager or
    protected environment configuration.
-   Add authentication and server-side role authorization before
    exposing worker or administrator functions publicly.
-   Validate and sanitize all user-submitted content on the backend.
-   Use HTTPS in deployed environments.
-   Define consent, data minimization, retention and deletion policies
    before collecting real residents' personal information.
-   Do not treat approximate geocoding as verified location evidence.
-   Do not claim that a complaint has been officially accepted by a
    municipality unless the system is integrated with and authorized by
    that municipality.

## Contributing

Contributions are welcome, especially around accessibility, language
support, usability testing, privacy and civic workflow design.

1.  Fork the repository.
2.  Create a feature branch.
3.  Make a focused change and add tests where appropriate.
4.  Verify the application with Docker Compose.
5.  Open a pull request describing the change and how it was tested.

For accessibility contributions, include the assistive technology,
browser, device and interaction method used during testing.

------------------------------------------------------------------------

**Namma Civic Voice --- civic services that listen to every voice.**
