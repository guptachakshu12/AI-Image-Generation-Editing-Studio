# ✨ ImageVerse - AI Image Generation & Editing Studio

Create. Transform. Edit. Imagine.

A full-stack AI-powered image generation and editing platform that brings text-to-image generation, image transformation, inpainting, background removal, and AI prompt enhancement together in one unified creative workspace.

Generate stunning visuals from text prompts, transform existing images, remove unwanted backgrounds, edit selected image regions, and organize your creative work through a single intuitive interface.

## 🚀 Overview

ImageVerse is designed to make AI-powered image creation and editing accessible through a modern, interactive workspace.

Powered by multiple AI providers and generative models, the platform allows users to generate images from text descriptions, transform existing images, modify specific regions using AI inpainting, and automatically remove image backgrounds.

Whether you want to create artwork from scratch, experiment with different visual styles, edit an existing image, or organize your generated visuals, ImageVerse brings these capabilities together in one application.

## 🖥️ Application Preview

Explore the interface and see how ImageVerse brings different AI image creation and editing capabilities together.

**Login Page**

<img width="1428" height="883" alt="Screenshot 2026-12-29 183406" src="https://github.com/user-attachments/assets/74a897a7-6756-4a4f-a1a6-dd8674c9e326" />


**Dashboard**

<img width="1642" height="902" alt="Screenshot 2026-12-29 183523" src="https://github.com/user-attachments/assets/5a252a3b-719c-4109-a708-9fb9ec041681" />


**Image Generation**

<img width="1671" height="912" alt="Screenshot 2026-12-29 183646" src="https://github.com/user-attachments/assets/fe0721c8-284c-4e01-b8e3-4ecc49bdbc73" />


**Image-to-Image Editing**

<img width="940" height="920" alt="Screenshot 2026-12-29 124919" src="https://github.com/user-attachments/assets/31284ed8-671f-4a73-b12d-7ebb25a34698" />


**AI Inpainting**

<img width="1917" height="962" alt="Screenshot 2026-12-29 151546" src="https://github.com/user-attachments/assets/6be475fc-9a52-47c4-8dd6-885fb6f8faf7" />


**Media Gallery**

<img width="1332" height="917" alt="Screenshot 2026-12-29 184039" src="https://github.com/user-attachments/assets/740cd865-0caf-46ff-be3b-c1017de427c2" />


**History**

<img width="1468" height="906" alt="Screenshot 2026-12-29 184206" src="https://github.com/user-attachments/assets/28146813-7a53-4318-a08e-1cc195f49c11" />


> Replace these screenshot paths with your actual screenshots before publishing the repository.

## ✨ Key Features

### 🎨 AI Image Generation

Generate original images from natural-language descriptions.

- Text-to-image generation.
- Negative prompt support.
- 10+ visual style presets.
- Multiple aspect ratios: 1:1, 16:9, and 9:16.
- Adjustable quality settings.
- Batch generation of 1–4 images.
- Automatic saving of generated images to the gallery.

### 🖼️ Image-to-Image Transformation

Transform existing images using AI and text instructions.

- Upload reference images.
- Provide custom transformation prompts.
- Adjust transformation strength settings.
- Preview original and generated images.
- Save edited images to the gallery.

### 🪄 AI Inpainting

Modify selected portions of an image without manually editing the entire picture.

- Interactive image canvas.
- Brush-based mask selection.
- Eraser tool for correcting selections.
- Adjustable brush size.
- Clear mask functionality.
- Prompt-based AI image editing.
- Preview and download the generated result.

### ✂️ Background Removal

Automatically remove image backgrounds using AI.

- Upload JPG, PNG, and WebP images.
- AI-powered background removal.
- Transparent PNG output.
- Checkerboard transparency preview.
- Download processed images.

### ✨ AI Prompt Enhancer

Improve image-generation prompts with AI.

- Transform simple descriptions into detailed prompts.
- Select preferred visual styles.
- Adjust creativity levels.
- Compare original and enhanced prompts.
- Copy enhanced prompts for image generation.

### 🖼️ Media Gallery

A centralized workspace for managing generated and edited images.

- Browse previously created images.
- Search and filter gallery items.
- View image previews and metadata.
- Inspect generation details and parameters.
- Download original images.
- Delete unwanted images.

### 📁 Collections

Organize creative work into custom collections.

- Create collections.
- Rename and update collection details.
- Delete collections.
- Add images from the gallery.
- View images grouped by collection.

### 🕘 Generation History

Keep track of previous image-generation activities.

- View previous generation records.
- Review prompts and generation settings.
- Access generated image previews.
- Inspect model and provider information.
- View seed and other available metadata.

### 🔐 Authentication & Security

Secure access to individual user workspaces.

- Email and password registration.
- Secure login using JWT authentication.
- Google Sign-In.
- Protected backend API endpoints.
- User-specific gallery and collection access.

### 💾 Workspace Persistence

Continue working without losing your progress.

- Preserve uploaded images across navigation.
- Restore tool settings and prompts after refresh.
- Retain generated and edited image references.
- Use IndexedDB for local workspace drafts.
- Retrieve saved images from the backend gallery.

---

## 🛠️ Technology Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- Axios
- Framer Motion
- Zustand
- Lucide React
- React Konva
- React Dropzone
- React Hot Toast

### Backend

- Python
- FastAPI
- SQLAlchemy (Async)
- SQLite
- aiosqlite
- Pydantic
- JWT Authentication
- Pillow
- rembg
- ONNX Runtime

### AI Providers & Models

| Provider | Model / Technology | Purpose |
|---|---|---|
| Cloudflare Workers AI | FLUX.1 Schnell | Text-to-image generation |
| Cloudflare Workers AI | FLUX.2 Klein 4B | Image-to-image transformation |
| Free.ai | Qwen Image Edit | AI inpainting |
| Google Gemini API | Gemini 3.5 Flash Lite | Prompt enhancement |
| rembg | BRIA RMBG 2.0 | Background removal |

---

## 🏗️ Application Architecture

ImageVerse follows a client-server architecture with a Next.js frontend communicating with a FastAPI backend through REST APIs.

```text
                  IMAGEVERSE
                       |
              +--------+--------+
              |                 |
         Next.js UI         FastAPI Backend
              |                 |
       +------+------+    +-----+------+
       |      |      |    |     |      |
    Generate Edit  Gallery Auth  AI   Database
       |      |      |    |     |      |
       +------+------+    |     |    SQLite
              |            |     |
          REST APIs        |  AI Providers
                           |     |
                       JWT Auth  +-- Cloudflare
                                 +-- Free.ai
                                 +-- Gemini
                                 +-- rembg
```

### How It Works

1. Users interact with the Next.js frontend.
2. The frontend sends requests to the FastAPI backend.
3. The backend validates requests and authenticates users.
4. AI-related requests are processed through the configured providers.
5. Generated and edited images are stored by the backend.
6. Image metadata, user information, collections, and generation records are stored in SQLite.
7. The frontend retrieves and displays results through authenticated API endpoints.

---

## 📂 Project Structure

```text
AI-Image-Generation-Editing-Studio/
│
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routes/
│   │   ├── services/
│   │   └── main.py
│   │
│   ├── generated/
│   ├── uploads/
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── dashboard/
│   │   │   ├── generate/
│   │   │   ├── image-to-image/
│   │   │   ├── inpainting/
│   │   │   ├── background-removal/
│   │   │   ├── prompt-enhancer/
│   │   │   ├── gallery/
│   │   │   ├── collections/
│   │   │   └── history/
│   │   │
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   └── types/
│   │
│   ├── public/
│   ├── package.json
│   └── .env.local
│
├── .env.example
├── .gitignore
└── README.md
```

---

## ⚙️ Getting Started

Follow these instructions to run ImageVerse locally.

### Prerequisites

Make sure you have installed:

- Python 3.10+
- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/guptachakshu12/AI-Image-Generation-Editing-Studio.git
```

Navigate to the project directory:

```bash
cd AI-Image-Generation-Editing-Studio
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows:

```cmd
venv\Scripts\activate
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the backend directory and configure the required API credentials and application settings.

Start the backend server:

```bash
uvicorn app.main:app --reload
```

The backend will be available at:

**http://127.0.0.1:8000**

FastAPI interactive API documentation:

**http://127.0.0.1:8000/docs**

### 3. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install the dependencies:

```bash
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start the development server:

```bash
npm run dev
```

The frontend will be available at:

**http://localhost:3000**

### 4. Open the Application

Visit:

**http://localhost:3000**

Create an account or sign in to access the ImageVerse workspace.

---

## 🔑 Environment Variables

Configure the following credentials in your backend `.env` file according to the environment variable names used in the application:

| Variable / Configuration | Description |
|---|---|
| Cloudflare Account ID | Cloudflare Workers AI account |
| Cloudflare API Token | Authentication for Cloudflare models |
| Free.ai API Key | Inpainting API authentication |
| Gemini API Key | Google Gemini prompt enhancement |
| JWT Secret Key | JWT token signing |
| Google OAuth Client ID | Google Sign-In configuration |
| Database URL | Database connection configuration |

Frontend configuration:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

**Note:** Never commit actual API keys, passwords, JWT secrets, or environment files to GitHub. Use `.env.example` with placeholder values.

---

## 🔌 API Documentation

The backend provides REST APIs for authentication, image generation, editing, gallery management, and other application features.

Main API modules include:

| Module | Description |
|---|---|
| Authentication | User registration, login, and profile |
| Generation | Text-to-image and batch generation |
| Image Editing | Image-to-image transformation |
| Inpainting | Mask-based image editing |
| Background Removal | AI background removal |
| Prompt Enhancement | AI prompt improvement |
| Gallery | Image management and downloads |
| Collections | Image collection management |
| History | Generation history |

Explore the interactive API documentation:

**http://127.0.0.1:8000/docs**

---

## 🔒 Security

- JWT-based authentication.
- Protected backend endpoints.
- Google ID token verification.
- User-specific resource access.
- Backend-side API credential management.
- Image upload validation.
- Authenticated image retrieval.

---

## 🚀 Future Enhancements

- More generative AI model integrations.
- Advanced image manipulation tools.
- Improved generation progress tracking.
- Additional export formats.
- Enhanced mobile and tablet experience.
- More advanced image organization features.

---

## 👨‍💻 Author

**Chakshu Gupta**

GitHub: [@guptachakshu12](https://github.com/guptachakshu12)

Project Repository: [AI Image Generation & Editing Studio](https://github.com/guptachakshu12/AI-Image-Generation-Editing-Studio)

---

## 📄 License

Developed for educational and project demonstration purposes.
