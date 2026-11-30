import React from 'react';
import './Explore.css';
import Navbar from '../../../partials/navbar/Navbar.jsx';
import UserFooter from '../../../partials/UserFooter/UserFooter';

const Explore = ({ onBackToHome }) => {
  const handleHomeClick = (e) => {
    if (onBackToHome) {
      e.preventDefault();
      onBackToHome();
    }
  };

  return (
    <>
      <main className="coming-soon-container">
        <Navbar />
        <div className="coming-soon-content">
          <h1 className="coming-soon-title">COMING SOON!</h1>
          <p className="coming-soon-description">
            We&apos;re currently developing this section of the project.
            <br />
            Hang tight—we&apos;ll be live before you know it!
          </p>
          <a
            href="/"
            className="coming-soon-btn"
            onClick={handleHomeClick}
          >
            BACK TO HOME
          </a>
        </div>
      </main>
      <UserFooter />
    </>
  );
};

export default Explore
