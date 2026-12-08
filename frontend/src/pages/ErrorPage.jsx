import { Link } from 'react-router-dom';

const ErrorPage = () => (
  <div className="flex flex-col items-center justify-center py-24 text-center">
    <p className="font-display text-7xl font-bold text-violet-400">404</p>
    <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
    <p className="mt-2 text-neutral-400">We can&apos;t seem to find the page you&apos;re looking for.</p>
    <Link
      to="/"
      className="mt-6 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-black transition hover:scale-105"
    >
      Go home
    </Link>
  </div>
);

export default ErrorPage;
