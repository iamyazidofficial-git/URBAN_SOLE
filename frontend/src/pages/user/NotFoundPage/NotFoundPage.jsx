import React from 'react';
import './NotFoundPage.css';
import Navbar from '../../../partials/navbar/Navbar.jsx';
import UserFooter from '../../../partials/UserFooter/UserFooter';

const NotFoundPage = ({ onBackToHome }) => {
  const handleHomeClick = (e) => {
    if (onBackToHome) {
      e.preventDefault();
      onBackToHome();
    }
  };

  return (
    <>
    <main className="not-found-container">
          <Navbar/>
      <div className="not-found-content">
        <h1 className="not-found-code">404</h1>
        <h2 className="not-found-title">PAGE NOT FOUND</h2>
        <p className="not-found-description">
          Sorry, the page you&apos;re looking for doesn&apos;t exist
          <br />
          or may have been moved.
        </p>
        <a 
          href="/" 
          className="not-found-btn" 
          onClick={handleHomeClick}
        >
          BACK TO HOME
        </a>
      </div>
    </main>
    <UserFooter/>
    </>
  );
};

export default NotFoundPage
