export default function Contact() {
  return (
    <section
      id="contact"
      className="section-overlap py-16 md:py-20 lg:py-24 bg-background relative overflow-hidden px-2 sm:px-4 md:px-8"
      aria-labelledby="contact-heading"
    >
      <div
        className="absolute inset-0 bg-linear-to-b from-background via-raised/35 to-background"
        aria-hidden="true"
      />
      <div
        className="absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative container-wide px-2 sm:px-4 md:px-6 mx-auto">
        <div className="max-w-3xl mx-auto">
          <div className="glass-card p-8 md:p-12 text-center">
            <span className="label-muted block mb-3 text-3xl">Contact Us</span>
            <h2
              id="contact-heading"
              className="text-display-md font-extrabold text-foreground mb-4"
            >
              Reach us directly by email
            </h2>
            <p className="text-body-md text-muted-foreground max-w-xl mx-auto mb-8">
              Questions, feedback, or school partnership requests are welcome.
            </p>
            <a
              href="mailto:contact@graspd.com"
              className="animated-border-btn-primary inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-inverse focus-ring"
            >
              contact@graspd.study
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
