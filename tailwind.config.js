/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./index.tsx",
    "./App.tsx",
    "./components/**/*.{ts,tsx}",
    "./services/**/*.{ts,tsx}",
  ],
  safelist: [
    'bg-blue-600', 'bg-green-600', 'bg-red-600', 'bg-purple-600',
    'bg-amber-600', 'bg-indigo-600', 'bg-pink-600', 'bg-teal-600',
    'bg-gray-600', 'bg-orange-600', 'bg-emerald-600', 'bg-rose-600'
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
