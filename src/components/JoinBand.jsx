import { Link } from '../lib/navigation.jsx';


/* Call-to-action band with a photo of students behind a soft light overlay,
   like the original's "Join 10,000+ students" strip. */
export default function JoinBand() {
  return (
    <section className="join-band" aria-labelledby="join-title">
      {/* Decorative photo: lazy-loaded <img> (a CSS background would load with the page) */}
      <img
        className="join-bg"
        src="/images/join-students.webp"
        alt=""
        width="1920"
        height="1280"
        loading="lazy"
        decoding="async"
      />
      <div className="container join-inner reveal">
        <h2 id="join-title">
          Join <span>10,000+</span> students
          <br />
          who trust us
        </h2>
        <Link to="/order" className="btn btn-accent btn-lg">
          Order Now
        </Link>
      </div>
    </section>
  );
}
