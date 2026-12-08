const Footer = () => (
  <footer className="border-t border-neutral-800 px-6 py-8 text-sm text-neutral-500">
    <div className="flex flex-col justify-between gap-2 sm:flex-row">
      <p>© {new Date().getFullYear()} Tunist · Music for every mood</p>
      <a
        href="https://github.com/vinit-solanki/Tunist"
        target="_blank"
        rel="noreferrer"
        className="hover:text-white"
      >
        Source on GitHub
      </a>
    </div>
  </footer>
);

export default Footer;
