# Wayfarer – Group Travel Coordination Hub

Wayfarer is a full-stack group travel coordination platform designed to help people plan, organize, and manage group journeys. It provides a centralized space for creating travel groups, coordinating rider journeys, sharing live locations, calculating routes, managing shared expenses, and storing travel photos.

The application is built using the MERN stack and integrates mapping, location search, cloud media storage, and payment services. The project focuses on practical application development, frontend and backend integration, API communication, authentication, data management, and handling external service failures.

## 1. Project Overview

Coordinating a group journey often involves multiple communication channels for route planning, location sharing, expense tracking, and sharing updates. Wayfarer brings these activities together in one application.

Users can register, authenticate, create or join travel groups, manage individual journeys, calculate routes, share location updates, maintain group expenses, and upload travel photographs.

The application follows a client-server architecture. The React frontend communicates with a Node.js and Express backend through REST APIs. MongoDB is used for persistent data storage, with an in-memory fallback available for development scenarios where a database connection is unavailable.

## 2. Features and Functionality

### User Authentication and Account Management

Wayfarer provides user registration and login functionality using email-based credentials and JWT authentication. Passwords are protected using BcryptJS, while authenticated requests are validated through backend middleware.

The application also includes subscription-related functionality with trial and paid subscription flows. Payment integrations are configured for Razorpay and Stripe, subject to the availability of the required credentials and provider configuration.

### Group and Convoy Management

Users can create travel groups, join existing groups, manage group information, and coordinate with other members. Group-related information is maintained through the backend and shared across the application.

The group management functionality is intended to provide a common workspace for participants to coordinate their travel plans.

### Route Planning and Individual Rider Journeys

The application integrates Mapbox GL JS for map rendering and Mapbox Directions API for route calculation.

Users can plan individual rider journeys and retrieve route information such as distance, estimated travel time, and alternative routes where supported by the API response.

Route information is represented using geographical data and displayed through the frontend map interface.

### Location Search and PIN-Code Lookup

Google Places API (New) is integrated for location autocomplete and place search. Google Geocoding services are used for location-related operations, including reverse geocoding.

The application also includes Indian PIN-code lookup functionality to support location selection within India.

These features depend on valid Google Cloud API credentials, enabled services, billing configuration, and appropriate API restrictions.

### Live Location Sharing

Wayfarer includes functionality for sharing rider location updates with other members of a travel group. This is intended to help participants coordinate their journeys and monitor the group's progress.

Actual location updates depend on browser location permissions and the availability of the relevant application services.

### Expense Management

The expense ledger allows users to maintain group travel expenses in Indian Rupees. Expense information can be managed through the application, and CSV export functionality is included for downloading expense records.

### Photo Gallery

The application includes a shared photo gallery for storing and viewing travel photographs. Cloudinary is used as the intended cloud media storage integration.

### SOS and Notifications

Wayfarer includes an SOS-related feature for emergency notifications within the group and toast notifications for displaying application feedback, including success and error messages.

The SOS functionality should be understood as an application-level notification feature, not a replacement for emergency services.

## 3. Technology Stack

### Frontend

The frontend is developed using React 18 and Vite. React Context API is used for shared application state, with Tailwind CSS providing the styling system.

Mapbox GL JS is used to render interactive maps and display journey routes. The frontend communicates with backend REST endpoints for authentication, group management, location services, expenses, and other application functionality.

### Backend

The backend is developed using Node.js and Express.js. It exposes REST APIs and contains the application logic for authentication, group coordination, journey management, and other operations.

Mongoose is used for MongoDB integration, while BcryptJS and JSON Web Tokens support password protection and authentication.

### Database and External Services

MongoDB is used for persistent storage. An in-memory fallback is included to support development when the MongoDB connection is unavailable.

The project integrates Mapbox for mapping and directions, Google Places and Geocoding APIs for location services, Cloudinary for media storage, and Razorpay and Stripe for payment-related functionality.

## 4. System Architecture

Wayfarer follows a client-server architecture in which the frontend communicates with the backend through REST APIs.

The React frontend handles user interaction, page rendering, form validation, application state, and map visualization. The Express backend processes requests, validates authentication, executes application logic, and interacts with the database or external services.

The application uses separate frontend and backend responsibilities to keep user interface logic independent from server-side processing.

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[AuthContext]
    B --> D[ConvoyContext]
    B --> E[Map and UI Components]

    C --> F[Express REST API]
    D --> F
    E --> F

    F --> G[Authentication Middleware]
    G --> H[Backend Routes and Services]
    H --> I[MongoDB / In-Memory Store]

    H --> J[Mapbox API]
    H --> K[Google Places and Geocoding]
    H --> L[Cloudinary]
    H --> M[Payment Providers]
```

The application uses `AuthContext` to manage authentication-related state and `ConvoyContext` for group and journey-related state. The backend contains route handlers, middleware, and data-management logic.

## 5. Project Structure

The repository is organized into separate frontend and backend directories.

```text
WAYFARER/
│
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── assets/
│   ├── package.json
│   └── .env.example
│
├── docs/
│   └── screenshots/
│
├── .gitignore
├── DESIGN.md
├── package.json
└── README.md
```

The exact files and subdirectories may vary as the project evolves. The frontend contains the user interface and client-side state management, while the backend contains API routes, middleware, configuration, and data operations.

## 6. Installation and Setup

### Prerequisites

Install Node.js and npm before setting up the application. A MongoDB instance or MongoDB Atlas connection is required for persistent database storage.

API credentials are required for the external services whose functionality is being used. These include Mapbox, Google Maps Platform, Cloudinary, and payment providers.

### Clone the Repository

```bash
git clone https://github.com/saimohith011-star/WAYFARER.git
cd WAYFARER
```

### Install Dependencies

Install the root dependencies, if applicable, and then install the frontend and backend dependencies.

```bash
npm install

cd backend
npm install

cd ../frontend
npm install
```

### Environment Configuration

Create the backend environment file using the provided example:

```bash
cd backend
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Configure the required backend variables in `backend/.env`. These may include:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret

GOOGLE_MAPS_API_KEY=your_google_maps_api_key
MAPBOX_ACCESS_TOKEN=your_mapbox_access_token

CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Create the frontend environment file:

```bash
cd ../frontend
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the frontend Mapbox token:

```env
VITE_MAPBOX_ACCESS_TOKEN=your_mapbox_public_access_token
```

Use your own credentials and keep secret keys out of source control. Do not commit `.env` files or expose private API credentials in screenshots or public documentation.

Some integrations may be unavailable until their provider credentials, API permissions, billing settings, and restrictions are configured correctly.

## 7. Running the Application

Start the backend from the backend directory:

```bash
cd backend
npm run dev
```

If the development script is not available, use the start script defined in the backend `package.json`.

Start the frontend in a separate terminal:

```bash
cd frontend
npm run dev
```

Vite normally makes the frontend available at:

```text
http://localhost:5173
```

The backend is configured to run on port `5000` by default.

The backend health endpoint can be checked at:

```text
http://localhost:5000/api/health
```

Make sure the frontend API configuration points to the correct backend URL.

## 8. API Overview

The backend exposes REST endpoints for the application's main functionality. These include authentication, user and group management, rider journeys, location services, expense management, photo operations, and subscription-related functionality.

Authentication-related endpoints handle user registration and login. Protected operations use JWT authentication middleware to validate requests.

Group and journey endpoints support group coordination and individual journey management. Location-related endpoints communicate with external mapping and place services. Expense and photo endpoints handle the application's corresponding data operations.

The exact endpoint paths, HTTP methods, request bodies, and response formats should be checked against the current route definitions in the `backend/routes` directory.

## 9. Testing and Validation

Testing and validation were considered during development to check the frontend build, backend startup, application integrations, and important user workflows.

The following checks were reported during the development process.

### Frontend Production Build

The frontend production build completed successfully, with Vite transforming the application modules. This checks that the frontend can be compiled for production.

Run the build using:

```bash
cd frontend
npm run build
```

### Backend Startup

The backend was started on port `5000`. The application includes an in-memory fallback for development when a MongoDB connection cannot be established.

### Mapbox Journey Tests

The Mapbox journey test script was reported as passing:

```bash
node backend/test_mapbox_journeys.js
```

This test was used to check journey-related Mapbox functionality.

### Google Places Integration Tests

The Google Places integration test script was run:

```bash
node backend/test_google_places_live.js
```

The reported results included successful Places Autocomplete, Place Details, PIN lookup, and frontend proxy checks. Geocoding and reverse-geocoding operations returned HTTP 503 because Google Cloud billing was not enabled for the required service.

### Browser Workflow Validation

Chrome-based end-to-end checks were reported for application workflows involving authentication, group operations, PIN lookup, billing-related functionality, photos, and toast notifications.

These checks were used to identify browser-side issues and verify important interactions. Results from external integrations remain dependent on the configured provider services.

### Additional Validation Areas

The project also requires attention to authentication edge cases, invalid input, expired sessions, unavailable external services, database disconnections, file uploads, and frontend error handling.

These areas are important for improving reliability and should be tested whenever the corresponding application code or integrations are changed.

## 10. Known Issues and Limitations

### MongoDB Connectivity

Persistent storage depends on a valid MongoDB connection. During development, a MongoDB Atlas connection attempt was blocked because the current IP address was not included in the Atlas network access configuration.

The application has an in-memory fallback, but data stored in memory is not persistent and can be lost when the backend process restarts.

### Google Cloud Billing

Google Places operations were reported to work during the integration checks, but Geocoding and reverse-geocoding requests returned HTTP 503 because the required Google Cloud billing configuration was unavailable.

These services need to be enabled and configured correctly before the complete location workflow can be relied upon.

### External API Dependencies

Mapbox, Google Maps Platform, Cloudinary, Razorpay, and Stripe depend on valid credentials and provider-side configuration. Missing credentials, service restrictions, billing problems, or network failures can affect the corresponding features.

### JWT Configuration

The JWT secret must be configured securely. Development and production environments should use appropriate secret-management practices. Production deployments must not rely on temporary or predictable secrets.

### Test Coverage

The project contains backend test scripts and reported browser-based workflow checks. Additional automated coverage would improve confidence in edge cases, failure scenarios, and frontend interactions.

### Backend Maintainability

Some backend data-management logic is concentrated in larger modules. Further separation of responsibilities into smaller services and modules would improve maintainability as the application grows.

### Frontend Warnings

Some non-blocking React JSX warnings involving the use of `class` instead of `className` were observed. These should be corrected to maintain clean React conventions.

## 11. Screenshots and Demo

Screenshots are included to demonstrate the application's interface and major workflows.

Store the screenshots in the following directory:

```text
docs/screenshots/
```

Recommended screenshots include the login page, registration page, dashboard, map interface, rider journey, expense ledger, and photo gallery.

Add the actual screenshot files using these names, or update the Markdown paths to match the filenames you upload.

### Login Page

![Wayfarer Login Page](<img width="1232" height="791" alt="image" src="https://github.com/user-attachments/assets/62f502fe-f9ee-4920-acf9-68269772351a" />
)

### Registration Page

![Wayfarer Registration Page](<img width="1260" height="867" alt="image" src="https://github.com/user-attachments/assets/3504802b-defe-416d-b66d-abed889513f4" />
)

### Dashboard

![Wayfarer Dashboard](<img width="595" height="783" alt="image" src="https://github.com/user-attachments/assets/e811611e-3021-41ec-9172-5e8c02676532" />
)

### Map and Route Planning

![Wayfarer Map and Route Planning](<img width="1148" height="503" alt="image" src="https://github.com/user-attachments/assets/a4c42ce8-ec8a-44da-92ce-992401ec1ece" />
)

### Rider Journey

![Wayfarer Rider Journey](<img width="1148" height="503" alt="image" src="https://github.com/user-attachments/assets/7d62bd11-6555-4f3f-a0a7-b20a38e3776c" />
)

### Expense Ledger

![Wayfarer Expense Ledger](<img width="1231" height="486" alt="image" src="https://github.com/user-attachments/assets/110cdf21-a413-4502-a45e-29657777b146" />
)

### Shared Photo Gallery

![Wayfarer Photo Gallery](<img width="1292" height="546" alt="image" src="https://github.com/user-attachments/assets/9b8c8a96-34aa-4bbd-81a8-20830a5f4653" />
)

## 12. Code0-Assisted Development Activities

Code0 was used as an AI development assistant during project analysis and improvement planning. Its role was to help inspect the existing codebase, understand implementation structure, identify potential problems, and evaluate areas requiring further validation.

The following activities describe the Code0-assisted workflows and the engineering considerations associated with them.

### Activity 1: Project Architecture and Codebase Analysis

The first activity focused on understanding the existing project architecture and identifying how the frontend, backend, database, and external services interact.

Code0 was used to examine the React application structure, Context API usage, Express backend organization, route handling, authentication middleware, and database access patterns. The analysis helped establish how the frontend communicates with backend APIs and how application state is maintained across the different modules.

The review also identified areas where responsibilities were concentrated in larger backend modules and where additional modularization could improve maintainability.

This activity helped create a clearer understanding of the existing implementation before making further changes. The architecture findings were used to organize the project documentation and identify areas that needed additional attention.

### Activity 2: Environment Configuration and Security Review

The second activity focused on environment variables, application configuration, and the handling of sensitive credentials.

Code0 was used to examine the configuration of MongoDB, JWT authentication, Google Maps services, Mapbox, Cloudinary, and payment integrations. The review highlighted the importance of separating development and production configurations and avoiding hardcoded credentials.

One important area identified during the review was JWT secret handling. Development environments may require temporary configuration for local execution, but production deployments must use a properly configured secret.

The analysis also highlighted the need for clearer handling of missing API credentials and external service failures. Environment examples and configuration practices were reviewed to make the project easier to set up without exposing sensitive values.

### Activity 3: Authentication and JWT Session-Management Review

The third activity focused on the authentication flow and the handling of user sessions.

Code0 was used to examine the relationship between the frontend authentication context, API requests, backend authentication middleware, and JWT validation. Particular attention was given to missing tokens, invalid tokens, expired tokens, and the handling of unauthorized requests.

The review highlighted the importance of rejecting unauthenticated requests, validating tokens consistently, and clearing stale client-side authentication state when a session becomes invalid.

The authentication implementation was also considered from a maintainability and security perspective. This helped identify areas where error responses and session handling should remain consistent between the frontend and backend.

### Activity 4: External API Integration and Error-Handling Review

The fourth activity focused on the application's dependency on external services.

Code0 was used to examine the integration points for Mapbox, Google Places, Google Geocoding, Cloudinary, and payment providers. The review considered how the application behaves when credentials are missing, requests fail, services are unavailable, or provider-side configuration is incomplete.

The development checks highlighted a practical issue with Google Cloud Geocoding: some Geocoding and reverse-geocoding requests returned HTTP 503 because billing was not enabled for the required service.

The review also identified the importance of handling provider errors clearly rather than allowing an external service failure to appear as an unexplained frontend issue.

This activity helped document external dependencies and distinguish application-side problems from provider configuration problems.

### Activity 5: Backend Testing and Code-Quality Review

The fifth activity focused on backend test scripts, application reliability, and code maintainability.

Code0 was used to inspect the backend organization, test scripts, data-management logic, and potential gaps in automated validation. The review considered database connection failures, in-memory fallback behavior, input validation, authentication edge cases, and external API error handling.

The analysis highlighted the need for more automated tests covering in-memory data operations, database disconnections, invalid requests, and integration failures. It also identified opportunities to split larger backend modules into smaller components with clearer responsibilities.

The review helped establish areas for future improvements in test coverage, validation, error handling, and maintainability.

### Overall Code0 Experience

Code0 helped accelerate codebase understanding and organize technical reviews across the project. It was useful for identifying potential weaknesses, examining configuration and integration dependencies, and planning improvements.

The suggestions produced by an AI development assistant still require engineering judgment. Code changes, security decisions, and test results must be checked against the actual implementation and application behavior before being accepted.

## 13. Future Improvements

Further development can improve the reliability, scalability, and maintainability of Wayfarer.

Potential improvements include expanding automated frontend and backend test coverage, improving database health monitoring, strengthening environment validation, and making external API failures easier to diagnose.

The backend can also be refactored into smaller service modules to reduce complexity. Additional improvements could include better real-time location synchronization, improved authorization rules for group operations, more comprehensive upload validation, and clearer API documentation.

## 14. Conclusion

Wayfarer brings together group travel coordination, route planning, location sharing, expense management, and photo sharing in a single full-stack application.

The project provided practical experience with React, Node.js, Express, MongoDB, REST API development, authentication, third-party integrations, environment configuration, and debugging application workflows.

Code0-assisted reviews contributed to understanding the codebase, identifying configuration and integration concerns, and planning improvements. The project also demonstrates the importance of testing application behavior, handling external dependencies, and documenting known limitations as part of software development.
