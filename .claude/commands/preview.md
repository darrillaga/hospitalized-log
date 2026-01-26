# Preview App

Start the development server and preview the application in your browser.

## Instructions

1. Install dependencies (if not already installed):

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

3. Open your browser to: http://localhost:3000

4. The app should hot-reload when you make changes to the code.

## What to Check

- **Responsive design**: Resize browser to test mobile, tablet, desktop views
- **Spanish i18n**: All text should be in Spanish
- **Authentication**: Try logging in with Google
- **Navigation**: Test all menu items and pages
- **Features**: Test creating notes, logging rounds, etc.

## Troubleshooting

If the server doesn't start:

- Check if port 3000 is already in use
- Verify all environment variables are set in `.env.local`
- Run `npm install` to ensure dependencies are up to date
- Check for TypeScript errors: `npm run type-check`
