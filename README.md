# wix2002_Skill4All

## Event and volunteer registration API

Apply `server/schema.sql` to the Supabase database before using the event endpoints. The API is mounted under `/api/v1`; all event and learning-management endpoints require a bearer token. Configure `SUPABASE_SERVICE_ROLE_KEY` on the server for database writes and profile updates; never expose it to the client. Create a public Supabase Storage bucket named `event-images` for uploaded event and lesson images.

### Student profiles

- `GET /auth/me` returns the signed-in user and, for students, a profile containing `fullName`, `matricNumber`, `phoneNumber`, `siswamail`, `faculty`, `programme`, and `yearOfStudy`. Missing profile values are returned as empty strings, except Siswamail, which defaults to the account email.
- `PATCH /auth/me/profile` accepts `{ "profile": { ...fieldsToUpdate } }` for editable student profile fields. Student Siswamail addresses must use `@siswa.um.edu.my`.

### NGO event workflow

- Upload images with `POST /uploads/images`, sending the file bytes as the request body and its image MIME type in `Content-Type` (JPEG, PNG, GIF, or WebP; maximum 8 MB). The response contains an `imageUrl` to use in event details or learning content.
- `POST /events` creates a draft after selecting `eventType`.
  - `VOLUNTEER` requires `title`, `slots`, `eventDate` (`YYYY-MM-DD`), `eventTime`, `location`, and `description`. `volunteerHours`, `imageUrl`, and `customFields` are optional.
  - `LEARNING` requires `title`, `description`, `startDate` (`YYYY-MM-DD`), and positive `learningHours`. `endDate` is optional (omit it for a permanent event); `imageUrl` is required before publishing.
- `PATCH /events/:eventId` updates a draft. For volunteer events, set `customFields` to labels such as `["Food allergies", "T-shirt size"]`.
- Learning-event owners customize its module at `GET /ngo/events/:eventId/module`. Add units with `POST /ngo/events/:eventId/units` using `unitType: "LEARNING"` or `"QUIZ"`. Learning-unit `content` uses `{ "blocks": [...] }`: paragraph and heading blocks contain `children` text items with optional `marks` (`bold`, `italic`, `underline`); image blocks use `{ "type": "image", "url": "https://...", "alt": "..." }`; video blocks use `{ "type": "video", "url": "https://...", "title": "..." }`.
- Add MCQ questions to quiz units with `POST /ngo/units/:unitId/questions`, using `{ "prompt": "...", "choices": ["A", "B"], "correctOption": 0 }`. A quiz must have at least three questions to publish.
- Draft units and questions can be edited with `PATCH /ngo/units/:unitId`, `PATCH /ngo/questions/:questionId`, or removed with their corresponding `DELETE` endpoints.
- `POST /events/:eventId/publish` publishes only after required event details are complete. Learning events additionally require an image, at least one unit, and at least three questions for every quiz. Published events/modules cannot be edited.
- `GET /ngo/events` lists the current NGO's drafts and published events. `GET /ngo/events/:eventId/registrations` returns participant profiles and custom responses to the event owner.

### Student event registration

- `GET /events` lists published events with `joined` and `remaining_slots` counts. `GET /events/:eventId` returns event details and custom field labels.
- `POST /events/:eventId/join` accepts `{ "profile": { "fullName", "matricNumber", "phoneNumber", "siswamail", "faculty", "programme", "yearOfStudy" }, "customResponses": { "Food allergies": "..." } }`. All listed profile fields are required for the registration and may differ from the saved profile for this event.
- `GET /events/:eventId/registration` returns the current student's registration, if any.

Event slot capacity is enforced in the database during registration, and each student can register for an event only once.