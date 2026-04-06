import React from 'react';
import './Header.css';
import { SearchIcon, BellIcon } from '../Icons/Icons';
import ThemeSwitch from '../../../../shared/ui/ThemeSwitch/ThemeSwitch';
import { profile } from '../../model/dashboardData';

export default function Header() {
  return (
    <header className="topbar">
      <div className="search-box">
        <SearchIcon />
        <input type="text" placeholder="Search tasks, team, or projects..." />
      </div>

      <div className="topbar-right">
        <ThemeSwitch />

        <button className="bell-button" type="button" aria-label="Notifications">
          <BellIcon />
          <span className="notif-dot" />
        </button>

        <div className="profile-box">
          <img src={profile.avatar} alt={profile.name} />
          <span>{profile.name}</span>
        </div>
      </div>
    </header>
  );
}
