import React from 'react';
import { ACCOUNTS } from '../constants';
import type { AccountKey } from '../types';

interface AvatarProps {
  accountKey: AccountKey;
  style?: React.CSSProperties;
}

export default function Avatar({ accountKey, style }: AvatarProps) {
  const acc = ACCOUNTS[accountKey] || ACCOUNTS.personal;
  const brand = window.CIKKABRAND || {};
  const src = accountKey === 'company' ? brand.cikkaPfp : brand.sujalPfp;
  if (src) {
    return (
      <div className={`avatar ${accountKey === 'company' ? 'company-pfp' : ''}`} style={style}>
        <img src={src} alt={acc.name} />
      </div>
    );
  }
  return (
    <div className="avatar" style={style}>
      {acc.avatarInitials}
    </div>
  );
}
