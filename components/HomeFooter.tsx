import React from 'react';
import './HomeFooter.css';

type FooterProps = {
  onLessons: () => void;
  onPractice: () => void;
  onTyping: () => void;
  onMouse: () => void;
  onGuide: () => void;
  onTop: () => void;
};

const paths = {
  book: 'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z',
  map: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  phone: 'M8 3H4q-2 0-1 4c1 7 7 13 14 14q4 1 4-1v-4l-5-2-2 2q-4-2-6-6l2-2Z',
  mail: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM3 6l9 7 9-7',
  chat: 'M4 17a9 9 0 1 1 4 3l-6 2ZM8 10h8M8 14h5',
  up: 'M12 20V4m-7 7 7-7 7 7',
  cap: 'M1 9l11-6 11 6-11 6ZM5 12v5q7 6 14 0v-5m3-2v7',
};

function Icon({name}: {name:keyof typeof paths}) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]}/>
  </svg>;
}

function Sea() {
  return <div className="sv-sea" aria-hidden="true">
    <svg viewBox="0 0 1440 100" preserveAspectRatio="none">
      <path fill="var(--surf)" d="M0 62Q150 3 358 51T770 46T1140 50T1440 40V100H0Z"/>
      <path fill="var(--swell)" d="M0 51Q135 98 312 53T720 63T1150 51T1440 59V100H0Z"/>
      <path fill="var(--ocean)" d="M0 58Q171 100 374 67T758 69T1130 66T1440 60V100H0Z"/>
    </svg>
    <svg className="sv-boat" viewBox="0 0 160 104">
      <path fill="#ffb214" d="m19 51 3 8 8 3-8 3-3 8-3-8-8-3 8-3zm113-37 3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/>
      <g transform="rotate(7 80 74)">
        <path stroke="#153a90" strokeWidth="4" strokeLinecap="round" d="M77 5v74"/>
        <path fill="#ff6953" d="M79 4l23 7-23 7Z"/>
        <path fill="#ffbd1f" d="M72 16v53H30Q54 50 72 16"/>
        <path fill="#ffde58" d="M72 16v37H47Q61 38 72 16"/>
        <path fill="white" stroke="#8bcaff" strokeWidth="2" d="M83 25q24 13 38 44H83q8-21 0-44Z"/>
        <path fill="#112f87" d="M26 74h103l-23 22H48Z"/>
        <path stroke="white" strokeLinecap="round" strokeWidth="5" d="M27 75h101"/>
        <path fill="none" stroke="#91ecff" strokeWidth="6" strokeLinecap="round" d="M14 91q16-6 38 0t42 0 46 0"/>
      </g>
    </svg>
  </div>;
}

const site = 'https://tinhocsaoviet.com/';
const external = {target:'_blank', rel:'noopener noreferrer'};

export default function HomeFooter(props:FooterProps) {
  return <footer className="sv-footer">
    <Sea/>
    <div className="sv-wrap">
      <div className="sv-footer-grid">
        <div className="sv-footer-intro">
          <div className="sv-footer-name">Go<b>10</b>Ngon</div>
          <p>Luyện gõ 10 ngón và chinh phục 7 hòn đảo cùng Sao Việt!</p>
          <button type="button" className="sv-footer-guide" onClick={props.onGuide}><Icon name="book"/>Hướng dẫn đặt tay</button>
        </div>
        <nav aria-label="Luyện tập">
          <h2>Luyện tập</h2>
          <button onClick={props.onLessons}>Bài học 10 ngón</button>
          <button onClick={props.onPractice}>Gõ văn bản</button>
          <button onClick={props.onTyping}>Game luyện phím</button>
          <button onClick={props.onMouse}>Game luyện chuột</button>
        </nav>
        <nav aria-label="Dành cho phụ huynh">
          <h2>Góc phụ huynh</h2>
          <a href={site+'khoa-hoc/khoa-hoc-lap-trinh-cho-tre-em-tu-6-den-14-tuoi/'} {...external}><Icon name="cap"/>Khóa học trẻ em</a>
          <a href={site+'ban-do-trung-tam-tin-hoc-sao-viet/'} {...external}><Icon name="map"/>Tìm cơ sở gần nhà</a>
          <a href={site} {...external}><Icon name="globe"/>tinhocsaoviet.com</a>
        </nav>
        <div className="sv-footer-contact">
          <h2>Liên hệ Sao Việt</h2>
          <a className="sv-footer-tel" href="tel:0931144858"><Icon name="phone"/>0931 144 858</a>
          <a href="mailto:trungtamtinhocsaoviet@gmail.com"><Icon name="mail"/>trungtamtinhocsaoviet@gmail.com</a>
          <a href="https://zalo.me/0931144858" {...external}><Icon name="chat"/>Nhắn tin qua Zalo</a>
        </div>
      </div>
      <div className="sv-footer-base">
        <span>© {new Date().getFullYear()} Trung tâm Tin học Sao Việt</span>
        <button onClick={props.onTop}>Về đầu trang <Icon name="up"/></button>
      </div>
    </div>
  </footer>;
}
