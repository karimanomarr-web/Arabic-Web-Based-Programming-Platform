import { NavLink } from 'react-router-dom'
import { useLang } from '../context/LangContext'

export default function Footer() {
  const { t } = useLang()

  const cols = [
    {
      title: t('المنتج', 'Product'),
      links: [
        { to: '/editor',     label: t('المحرر', 'Editor') },
        { to: '/challenges', label: t('التحديات', 'Challenges') },
        { to: '/community',  label: t('المجتمع', 'Community') },
        { to: '#',           label: t('التعليم', 'Education') },
      ],
    },
    {
      title: t('المجتمع', 'Community'),
      links: [
        { to: '#', label: t('المنتدى', 'Forum') },
        { to: '#', label: t('المدونة', 'Blog') },
        { to: '#', label: 'Discord' },
        { to: '#', label: t('الأحداث', 'Events') },
      ],
    },
    {
      title: t('الشركة', 'Company'),
      links: [
        { to: '#', label: t('عنّا', 'About') },
        { to: '#', label: t('الوظائف', 'Careers') },
        { to: '#', label: t('الخصوصية', 'Privacy') },
        { to: '#', label: t('الشروط', 'Terms') },
      ],
    },
  ]

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <NavLink to="/" className="nav-logo" style={{ fontSize: '1.2rem', textDecoration: 'none' }}>
              <div className="logo-icon" style={{ width: 30, height: 30, display:'flex', alignItems:'center', justifyContent:'center' }}><i className="fi fi-rr-keyboard" style={{fontSize:14}}/></div>
              <span className="logo-text"><span>كود</span> عربي</span>
            </NavLink>
            <p style={{ marginTop: 16, fontSize: '0.9rem', color: 'var(--clr-text-secondary)', maxWidth: 280 }}>
              {t('منصة البرمجة العربية الأولى على الإنترنت. للمطورين، من المطورين.', 'The first Arabic online coding platform. For developers, by developers.')}
            </p>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              {[
                { icon:<i className="fi fi-brands-twitter" style={{fontSize:15}}/> },
                { icon:<i className="fi fi-brands-github"  style={{fontSize:15}}/> },
                { icon:<i className="fi fi-brands-discord" style={{fontSize:15}}/> },
                { icon:<i className="fi fi-brands-youtube" style={{fontSize:15}}/> },
              ].map((s, i) => (
                <a key={i} href="#" style={{ width:36, height:36, background:'var(--clr-card)', border:'1px solid var(--clr-border)', borderRadius:'var(--r-sm)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--clr-text-muted)', transition:'all var(--t-normal)' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor='var(--clr-border-glow)'; e.currentTarget.style.color='var(--clr-primary)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor='var(--clr-border)'; e.currentTarget.style.color='var(--clr-text-muted)' }}>
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {cols.map(col => (
            <div key={col.title}>
              <h5 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 16, color: 'var(--clr-text-primary)' }}>{col.title}</h5>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {col.links.map(link => (
                  <li key={link.label}>
                    <a href={link.to} style={{ color: 'var(--clr-text-secondary)', fontSize: '0.88rem', transition: 'color var(--t-normal)' }}
                      onMouseEnter={e => e.target.style.color = 'var(--clr-primary)'}
                      onMouseLeave={e => e.target.style.color = 'var(--clr-text-secondary)'}
                    >{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="footer-bottom">
          <p style={{ fontSize: '0.85rem', color: 'var(--clr-text-muted)' }}>
            © 2026 {t('كود عربي. جميع الحقوق محفوظة.', 'Arab Code. All rights reserved.')}
          </p>
          <p style={{ fontSize: '0.82rem', color: 'var(--clr-text-muted)' }}>
            {t('صُنع بـ','Made with')} <i className="fi fi-ss-heart" style={{fontSize:12,color:'var(--clr-pink)',verticalAlign:'middle',margin:'0 3px'}}/> {t('للمبرمجين العرب','for Arab developers')}
          </p>
        </div>
      </div>
    </footer>
  )
}
