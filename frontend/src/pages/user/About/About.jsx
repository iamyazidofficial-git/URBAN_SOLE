import React from "react";
import { Link } from "react-router-dom";
import Navbar from "../../../partials/navbar/Navbar.jsx"
import UserFooter from "../../../partials/UserFooter/UserFooter";
import "./About.css";

const About = () => {
  return (
    <div className="us-about-page">
      <Navbar />

      <main className="us-about-main">
        {/* Hero Section */}
        <section className="us-about-hero">
          <div className="us-about-hero-grid">
            <div className="us-about-hero-copy-col">
              <h1 className="us-about-hero-title">
                ABOUT
                <br />
                URBAN SOLE
              </h1>
              <h2 className="us-about-hero-subtitle">
                Step into your style. Walk with confidence.
              </h2>
              <p className="us-about-hero-desc">
                Urban Sole is a modern footwear destination built for people who
                believe great style starts from the ground up. We bring together
                everyday comfort, contemporary design, and quality footwear for
                every journey.
              </p>
            </div>

            <div className="us-about-hero-media-col">
              <div className="us-about-hero-img-wrap">
                <img
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDyRVysgc2zVV3H1YYL8YDUTQkM92IB3PexWvV_YUdypB8Kh8y9e0_s01FdnZ5jgx7aMuoPvnGrmI8sQtIvqfS4-M_NxpMfx50d41-SaMui1mEKhTJ6DRnQwgPqVdEO8DzQ_vYekbAZsix1CuXPv9oISih3UKtjomXms6zHiVwhO1dpSB_j4ozt1TxP5vMtR8G6Bunsh73tenAiaQF8yUQoSr12M47-j0-qRs5C1PGr"
                  alt="White minimalist sneakers on concrete architectural steps"
                  className="us-about-hero-img"
                  loading="lazy"
                  decoding="async"
                />
                <span className="us-about-hero-badge">Sole | About Us</span>
              </div>
            </div>
          </div>
        </section>

        {/* Our Story Section */}
        <section className="us-about-story">
          <div className="us-about-story-grid">
            <div className="us-about-story-media-col">
              <div className="us-about-story-img-wrap">
                <img
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDz6dAOO1PLi9xxPle-UR-79cJerAafZaD9Tp3U40gQ2sHTIlKPcU5NjalDoangDH9DGFkUiDzmi52yPaqP5_scm3GOCdxxUX0plmxzER6LwkCaynbzKuYF8863E9KQMzoYitAXgJVHBKjumEwR376KHrNO3AZOb8Vor8ZAg6bt3veajSlSQIBxdmDEGtnUXHnCcw-a_SmZSQPTjll3HW3RARzEbNnNbZH53hnVLjLu"
                  alt="Person walking on modern paved street wearing black footwear and tailored trousers"
                  className="us-about-story-img"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>

            <div className="us-about-story-copy-col">
              <span className="us-about-story-eyebrow">OUR STORY</span>
              <h2 className="us-about-story-title">BUILT FOR EVERY STEP</h2>
              <p className="us-about-story-desc">
                Urban Sole was created with a simple idea — finding the right
                pair of shoes should be easy, enjoyable, and inspiring. From
                everyday essentials to sports footwear and modern street styles,
                we carefully curate footwear designed to fit different
                lifestyles.
              </p>
            </div>
          </div>
        </section>

        {/* Our Mission Banner */}
        <section className="us-about-mission">
          <div className="us-about-mission-box">
            <span className="us-about-mission-eyebrow">OUR MISSION</span>
            <h2 className="us-about-mission-title">
              MAKING EVERY STEP BETTER
            </h2>
            <p className="us-about-mission-desc">
              Our mission is to bring together comfort, quality, and style in
              one seamless shopping experience. We want every customer to feel
              confident in what they wear.
            </p>
          </div>
        </section>

        {/* Why Choose Urban Sole */}
        <section className="us-about-why">
          <h2 className="us-about-why-title">WHY CHOOSE URBAN SOLE</h2>

          <div className="us-about-why-grid">
            <div className="us-about-why-card">
              <div className="us-about-why-icon">
                <svg
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="us-about-why-card-title">QUALITY FOOTWEAR</h3>
              <p className="us-about-why-card-desc">
                Comfort, durability, and premium materials designed for
                everyday use.
              </p>
            </div>

            <div className="us-about-why-card">
              <div className="us-about-why-icon">
                <svg
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-6 4.5h.008v.008H7.5V6zm0 3h.008v.008H7.5V9z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="us-about-why-card-title">MODERN STYLE</h3>
              <p className="us-about-why-card-desc">
                Contemporary, architectural designs tailored for modern everyday
                fashion.
              </p>
            </div>

            <div className="us-about-why-card">
              <div className="us-about-why-icon">
                <svg
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="us-about-why-card-title">EASY SHOPPING</h3>
              <p className="us-about-why-card-desc">
                A streamlined, simple online experience focused on clarity and
                speed.
              </p>
            </div>

            <div className="us-about-why-card">
              <div className="us-about-why-icon">
                <svg
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="us-about-why-card-title">CUSTOMER FIRST</h3>
              <p className="us-about-why-card-desc">
                A reliable, enjoyable experience with dedicated support at every
                step.
              </p>
            </div>
          </div>
        </section>

        {/* Three Pillars */}
        <section className="us-about-pillars">
          <div className="us-about-pillars-inner">
            <div className="us-about-pillars-grid">
              <div className="us-about-pillar-item">
                <div className="us-about-pillar-num">01</div>
                <div className="us-about-pillar-label">COMFORT</div>
              </div>
              <div className="us-about-pillar-item">
                <div className="us-about-pillar-num">02</div>
                <div className="us-about-pillar-label">QUALITY</div>
              </div>
              <div className="us-about-pillar-item">
                <div className="us-about-pillar-num">03</div>
                <div className="us-about-pillar-label">CONFIDENCE</div>
              </div>
            </div>
          </div>
        </section>

        {/* Call To Action */}
        <section className="us-about-cta">
          <h2 className="us-about-cta-title">
            YOUR JOURNEY
            <br />
            STARTS HERE
          </h2>
          <p className="us-about-cta-desc">
            Whether you're looking for everyday essentials, a fresh streetwear
            look, or footwear for your next workout, Urban Sole is here to help
            you find your perfect pair.
          </p>
          <div>
            <Link to="/user/home" className="us-about-cta-btn">
              SHOP NOW
            </Link>
          </div>
        </section>
      </main>

      <UserFooter />
    </div>
  );
};

export default About;