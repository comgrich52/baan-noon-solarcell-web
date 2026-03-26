import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Target } from 'lucide-react'; 

type Lang = 'th' | 'en';
type DetailType = 'service' | 'project' | 'article' | 'about' | 'category';
type Localized = { th: string; en: string };
type QuoteForm = { fullName: string; company: string; phone: string; email: string; details: string };
type DetailPage = { type: DetailType; slug: string } | null;
type HeroData = { type: 'image' | 'video'; url: string };

type ContentItem = {
  slug: string;
  title: Localized;
  description: Localized;
  image: string;
  category?: 'maintenance' | 'installation';
  highlights: Localized;
  suitable: Localized;
  status?: string;
  sortOrder?: number;
};

type GalleryItem = {
  project_slug: string;
  image_url: string;
  caption: Localized;
  status?: string;
  sortOrder?: number;
};
type AboutItem = { type: 'text' | 'image'; content: Localized; caption?: Localized };
type BrandItem = { name: string; url: string };

type ContentApiResponse = {
  hero?: Array<Record<string, unknown>>;
  services?: Array<Record<string, unknown>>;
  projects?: Array<Record<string, unknown>>;
  articles?: Array<Record<string, unknown>>;
  projects_gallery?: Array<Record<string, unknown>>;
  about_us?: Array<Record<string, unknown>>;
  brands?: Array<Record<string, unknown>>;
};

function svgDataUri(svg: string) { return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`; }
function escapeXml(text: string) { return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;'); }
function createIllustration(title: string) {
  const safeTitle = escapeXml(title);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600"><rect width="960" height="600" fill="#f8fafc"/><text x="480" y="300" font-family="sans-serif" font-size="32" fill="#64748b" text-anchor="middle">${safeTitle}</text></svg>`;
  return svgDataUri(svg);
}
function t(lang: Lang, text: Localized) { return text ? text[lang] : ''; }

const API_URL = 'https://script.google.com/macros/s/AKfycbxLaSymj28M19AswsZI2GnaTvcN6LLlSYghHYPGPjjcpVPVgjlAIx0KmVSP3E-CYrz0bw/exec'; 
const SHEET_SUBMIT_URL = API_URL;

const ui = {
  brandSubtitle: { th: 'Solar PM • Diagnostics • Cleaning • Reliability', en: 'Solar PM • Diagnostics • Cleaning • Reliability' },
  nav: { home: { th: 'หน้าแรก', en: 'Home' }, about: { th: 'เกี่ยวกับเรา', en: 'About Us' }, services: { th: 'บริการ', en: 'Services' }, projects: { th: 'ผลงาน', en: 'Projects' }, articles: { th: 'ข่าวสาร', en: 'Insights' }, contact: { th: 'ติดต่อเรา', en: 'Contact' } },
  callNow: { th: 'โทร 080-569-2959', en: 'Call 080-569-2959' },
  filterAll: { th: 'ทั้งหมด', en: 'All' }, 
  filterPM: { th: 'งานบำรุงรักษา (PM)', en: 'Maintenance' }, 
  filterInstall: { th: 'งานติดตั้ง', en: 'Installation' },
  heroTitle: { th: 'ดูแลระบบโซลาร์ครบวงจร ด้วยวิศวกรมืออาชีพ', en: 'End-to-end solar care with professional engineers.' },
  heroDesc: { th: 'เราให้บริการ PM ระบบโซลาร์ งานตรวจวิเคราะห์ งานล้างแผง และงานออกแบบติดตั้งระบบป้องกันฟ้าผ่า เพื่อความปลอดภัยและประสิทธิภาพสูงสุดของโครงการคุณ', en: 'We provide solar PM, diagnostics, panel cleaning, and lightning protection system services for the ultimate safety and efficiency of your project.' },
  ctaQuote: { th: 'ขอใบเสนอราคา', en: 'Request a Quote' }, 
  ctaCallback: { th: 'ติดต่อกลับ', en: 'Request Callback' }, 
  ctaServices: { th: 'ดูบริการของเรา', en: 'Explore Services' },
  aboutTitle: { th: 'เกี่ยวกับเรา', en: 'About Us' }, aboutDesc: { th: 'Baannoon Solarcell มุ่งมั่นให้บริการด้านวิศวกรรมไฟฟ้าและพลังงานทดแทนแบบครบวงจร...', en: 'Baannoon Solarcell is dedicated to providing comprehensive electrical engineering...' },
  servicesTitle: { th: 'บริการของเรา', en: 'Our Services' }, servicesDesc: { th: 'เรามอบบริการวิศวกรรมไฟฟ้าแบบครบวงจร ที่เน้นความปลอดภัยและประสิทธิภาพสูงสุด', en: 'We deliver complete electrical engineering services...' },
  equipmentTitle: { th: 'เครื่องมือและแบรนด์มาตรฐาน', en: 'Standardized Tools & Equipment' }, equipmentDesc: { th: 'เราเลือกใช้เครื่องมือวัดและอุปกรณ์ไฟฟ้าจากแบรนด์ชั้นนำระดับโลก เพื่อความแม่นยำและปลอดภัยสูงสุดในทุกโครงการ', en: 'We use measuring tools from world-class brands.' },
  projectsTitle: { th: 'ผลงานการทำงานที่ผ่านมาของเรา เพื่อให้ลูกค้าเห็นภาพการให้บริการที่ได้มาตรฐาน', en: 'Our past projects demonstrating standardized service quality.' },
  galleryTitle: { th: 'ภาพบรรยากาศการทำงาน', en: 'Project Gallery' },
  articlesTitle: { th: 'ข่าวสารและบทความ', en: 'Insights & Articles' }, articlesDesc: { th: 'ใช้บทความช่วยสร้างความน่าเชื่อถือ และตอบคำถามเบื้องต้นให้ลูกค้า', en: 'Use educational articles to build trust.' },
  contactTitle: { th: 'ติดต่อเรา', en: 'Contact Us' }, phone: { th: 'โทรศัพท์', en: 'Phone' }, email: { th: 'อีเมล', en: 'Email' }, lineOfficial: { th: 'LINE Official', en: 'LINE Official' }, taxId: { th: 'เลขประจำตัวผู้เสียภาษี', en: 'Tax ID' },
  footerDesc: { th: 'ผู้ให้บริการด้าน Solar PM, Diagnostics, Thermal Scan และ Solar Panel Cleaning', en: 'Provider of Solar PM, Diagnostics, Thermal Scan, and Solar Panel Cleaning services.' }, 
  footerMenu: { th: 'เมนูลัด', en: 'Quick links' }, 
  footerRights: { th: '© 2026 BAAN NOON GREEN GROUP LIMITED PARTNERSHIP. All rights reserved.', en: '© 2026 BAAN NOON GREEN GROUP LIMITED PARTNERSHIP. All rights reserved.' },
  detailSuitable: { th: 'เหมาะสำหรับ', en: 'Best suited for' }, detailSuitableText: { th: 'บ้านพักอาศัย อาคารพาณิชย์ โรงงาน หรือโครงการที่ต้องการดูแลระบบอย่างมีมาตรฐาน', en: 'Suitable for residential, commercial, and industrial sites.' }, detailHighlights: { th: 'จุดเด่นของหัวข้อนี้', en: 'Key Highlights' },
  quoteTitle: { th: 'แบบฟอร์มติดต่อกลับ', en: 'Contact callback form' }, quoteDesc: { th: 'กรอกข้อมูลเบื้องต้นเพื่อให้ทีมงานติดต่อกลับ', en: 'Fill in the basic information.' },
  formName: { th: 'ชื่อ-นามสกุล', en: 'Full name' }, formCompany: { th: 'ชื่อบริษัท', en: 'Company name' }, formPhone: { th: 'เบอร์โทรศัพท์', en: 'Phone number' }, formEmail: { th: 'อีเมล', en: 'Email' }, formService: { th: 'เลือกประเภทงาน', en: 'Select service' }, formSystem: { th: 'เลือกขนาดระบบ', en: 'Select system size' }, formDetails: { th: 'รายละเอียดโครงการ / ลักษณะปัญหา / บริการที่ต้องการ', en: 'Project details' }, 
  formAddPm: { th: 'รับสิทธิ์ตรวจเช็คบำรุงรักษาระบบโซลาร์เซลล์ (สแกนความร้อน, ขันจุดต่อสาย, วัดค่าพารามิเตอร์) เพิ่มเพียง 500.- บาท เท่านั้น', en: 'Add Solar PM Check (Thermal Scan, Torquing, Parameter Check) for only 500 THB' }, 
  formClose: { th: 'ปิด', en: 'Close' }, formSubmit: { th: 'ส่งข้อมูล', en: 'Submit' }, formSubmitting: { th: 'กำลังส่งข้อมูล...', en: 'Submitting...' }, formError: { th: 'กรุณากรอกข้อมูลให้ครบถ้วน', en: 'Please complete required fields.' }, formSubmitError: { th: 'ไม่สามารถส่งข้อมูลได้ กรุณาลองใหม่อีกครั้ง', en: 'Unable to submit. Please try again.' }, formSuccess: { th: 'รับข้อมูลเรียบร้อย ทีมงานจะติดต่อกลับโดยเร็ว', en: 'Information received. Our team will contact you soon.' },
  linePopupTitle: { th: 'LINE Official', en: 'LINE Official' }, linePopupDesc: { th: 'สแกน QR หรือกดเปิด LINE', en: 'Scan QR or open LINE to chat.' }, lineOpen: { th: 'เปิด LINE', en: 'Open LINE' },
};

const serviceDropdownOptions = [ { key: 'cleaning', th: 'ล้างแผงโซลาร์เซลล์', en: 'Solar Panel Cleaning' }, { key: 'pm', th: 'ตรวจเช็กระบบโซลาร์เซลล์ (PM)', en: 'Solar System Checkup (PM)' }, { key: 'diagnostics', th: 'ตรวจวิเคราะห์ปัญหา', en: 'System Diagnostics' }, { key: 'lightning', th: 'ติดตั้งระบบป้องกันฟ้าผ่า', en: 'Lightning Protection Installation' }, { key: 'other', th: 'อื่นๆ', en: 'Other Services' }, ];

const systemSizeOptions = [ 
  { th: 'บ้านพักอาศัย (5kWp) ราคาเริ่มต้นที่ 2,800 .- บาท', en: 'Residential (5kWp) starting price 2,800 .- THB' }, 
  { th: 'บ้านพักอาศัย (10kWp) ราคาเริ่มต้นที่ 3,000 .- บาท', en: 'Residential (10kWp) starting price 3,000 .- THB' }, 
  { th: 'อาคารพาณิชย์ (15-30kWp)', en: 'Commercial (15-30kWp)' }, 
  { th: 'โรงงานขนาดเล็ก (30-100 kWp)', en: 'Small Factory (30-100 kWp)' }, 
  { th: 'โรงงานขนาดกลาง (100-500 kWp)', en: 'Medium Factory (100-500 kWp)' }, 
  { th: 'โรงงานขนาดใหญ่ (500 kWp+)', en: 'Large Factory (500 kWp+)' }, 
  { th: 'ไม่แน่ใจ', en: 'Not sure' }, 
];

export default function App() {
  const [lang, setLang] = useState<Lang>('th');
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [lineOpen, setLineOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [detailPage, setDetailPage] = useState<DetailPage>(null);
  
  const [heroData, setHeroData] = useState<HeroData>({
    type: 'image',
    url: createIllustration('BAAN NOON SOLARCELL'),
  });
  const [brandsData, setBrandsData] = useState<BrandItem[]>([]);
  const [servicesData, setServicesData] = useState<ContentItem[]>([]);
  const [projectsData, setProjectsData] = useState<ContentItem[]>([]);
  const [articlesData, setArticlesData] = useState<ContentItem[]>([]);
  const [galleryData, setGalleryData] = useState<GalleryItem[]>([]);
  const [aboutData, setAboutData] = useState<AboutItem[]>([]);

  const [serviceType, setServiceType] = useState('');
  const [systemSize, setSystemSize] = useState('');
  const [addPmCheck, setAddPmCheck] = useState(false);
  const [quoteForm, setQuoteForm] = useState<QuoteForm>({ fullName: '', company: '', phone: '', email: '', details: '', });
  const [quoteError, setQuoteError] = useState('');
  const [quoteSuccess, setQuoteSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const lineLink = 'https://line.me/ti/p/~@304sstkn';

  const navItems = useMemo(() => [{ id: 'home', label: t(lang, ui.nav.home) }, { id: 'about', label: t(lang, ui.nav.about) }, { id: 'services', label: t(lang, ui.nav.services) }, { id: 'projects', label: t(lang, ui.nav.projects) }, { id: 'articles', label: t(lang, ui.nav.articles) }, { id: 'contact', label: t(lang, ui.nav.contact) }], [lang]);

  const goToSection = (id: string) => { 
    if (id === 'about') { setDetailPage({ type: 'about', slug: 'company-story' }); window.scrollTo(0,0); return; }
    setDetailPage(null); setActiveSection(id); 
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 10); 
  };
  
  function openDetail(type: DetailType, slug: string) { setDetailPage({ type, slug }); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function handleFormChange(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) { const { name, value } = e.target; setQuoteForm((prev) => ({ ...prev, [name]: value })); }

  function resetQuoteForm() {
  setQuoteForm({
    fullName: '',
    company: '',
    phone: '',
    email: '',
    details: '',
  });
  setServiceType('');
  setSystemSize('');
  setAddPmCheck(false);
  setQuoteError('');
}

  async function handleQuoteSubmit() {
  if (!quoteForm.fullName.trim() || !quoteForm.phone.trim() || !serviceType || !systemSize) {
    setQuoteError(t(lang, ui.formError));
    setQuoteSuccess(false);
    return;
  }

  setIsSubmitting(true);
  setQuoteError('');
  setQuoteSuccess(false);

  const selectedServiceText =
    serviceDropdownOptions.find((opt) => opt.key === serviceType)?.[lang] || serviceType;

  const payload = {
    fullName: quoteForm.fullName.trim(),
    company: quoteForm.company.trim(),
    phone: quoteForm.phone.trim(),
    email: quoteForm.email.trim(),
    serviceType: selectedServiceText,
    systemSize,
    language: lang,
    addPmCheck,
    details: quoteForm.details.trim(),
  };

  try {
    await fetch(SHEET_SUBMIT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });

    setQuoteSuccess(true);
    resetQuoteForm();

    setTimeout(() => {
      setQuoteOpen(false);
      setQuoteSuccess(false);
    }, 1500);
  } catch (error) {
    setQuoteSuccess(false);
    setQuoteError(t(lang, ui.formSubmitError));
  } finally {
    setIsSubmitting(false);
  }
}

  const isPublished = (value: unknown) => String(value ?? 'publish').trim().toLowerCase() === 'publish';
  const sortByOrder = (a: any, b: any) => Number(a?.sort_order ?? 9999) - Number(b?.sort_order ?? 9999);

  const mapData = (item: any): ContentItem => ({
    slug: String(item.slug || ''),
    title: { th: String(item.title_th || ''), en: String(item.title_en || item.title_th || '') },
    description: { th: String(item.description_th || ''), en: String(item.description_en || item.description_th || '') },
    image: item.image_url || createIllustration(String(item.title_en || item.title_th || '')),
    category: item.category,
    highlights: { th: String(item.highlight_th || ''), en: String(item.highlight_en || '') },
    suitable: { th: String(item.suitable_th || ''), en: String(item.suitable_en || '') },
    status: String(item.status || 'publish').toLowerCase(),
    sortOrder: Number(item.sort_order || 9999),
  });

  useEffect(() => {
  fetch(API_URL)
    .then((res) => res.json())
    .then((data: ContentApiResponse) => {
      const hero = data.hero?.[0];

      if (hero) {
        setHeroData({
          type: (hero.type as 'image' | 'video') ?? 'image',
          url: String(hero.media_url ?? ''),
        });
      }

      if (data.services) {
        setServicesData(data.services.filter((item) => isPublished(item.status)).sort(sortByOrder).map(mapData));
      }

      if (data.articles) {
        setArticlesData(data.articles.filter((item) => isPublished(item.status)).sort(sortByOrder).map(mapData));
      }

      if (data.projects) {
        setProjectsData(data.projects.filter((item) => isPublished(item.status)).sort(sortByOrder).map(mapData));
      }

      if (data.projects_gallery) {
        setGalleryData(
          data.projects_gallery
            .filter((item) => isPublished(item.status))
            .sort(sortByOrder)
            .map((item: any) => ({
              project_slug: item.project_slug,
              image_url: item.image_url,
              caption: { th: item.caption_th || '', en: item.caption_en || '' },
              status: String(item.status || 'publish').toLowerCase(),
              sortOrder: Number(item.sort_order || 9999),
            }))
        );
      }

      if (data.about_us) {
        setAboutData(
          data.about_us.map((item: any) => ({
            type: item.section_type,
            content: { th: item.content_th, en: item.content_en },
            caption: { th: item.image_caption_th, en: item.image_caption_en },
          }))
        );
      }

      if (data.brands) {
        setBrandsData(
          data.brands.map((b: any) => ({
            name: b.name,
            url: b.image_url,
          }))
        );
      }
    })
    .catch(console.error);
}, []);

  const projectGallery = useMemo(() => {
    if (detailPage?.type !== 'project') return [];
    return galleryData.filter((img) => img.project_slug === detailPage.slug);
  }, [detailPage, galleryData]);

  const currentProject = useMemo(() => {
  if (detailPage?.type !== 'project') return null;
  return projectsData.find((p) => p.slug === detailPage.slug) ?? null;
}, [detailPage, projectsData]);

  const standardDetailContent = useMemo(() => {
    if (!detailPage) return null;
    if (detailPage.type === 'service') return servicesData.find(s => s.slug === detailPage.slug) ?? null;
    if (detailPage.type === 'article') return articlesData.find(a => a.slug === detailPage.slug) ?? null;
    return null;
  }, [detailPage, servicesData, articlesData]);

  useEffect(() => {
    if (detailPage) return;
    const handleScroll = () => {
      const sections = ['home', 'services', 'projects', 'articles', 'contact'];
      for (const id of sections) {
        const element = document.getElementById(id);
        if (element) { const rect = element.getBoundingClientRect(); if (rect.top <= 160 && rect.bottom >= 160) { setActiveSection(id); break; } }
      }
    };
    window.addEventListener('scroll', handleScroll); handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [detailPage]);

  const isResidentialSelected = systemSize.includes('บ้านพักอาศัย') || systemSize.includes('Residential');

  return (
    <div className="app-root">
      <div className="page">
        <header className="topbar">
          <div className="topbar-inner">
            <div className="brand" onClick={() => goToSection('home')} role="button" tabIndex={0}>
              <div className="logo-box">
               <img src="/logo.png" alt="BAAN NOON SOLARCELL" className="brand-logo-img" />
              </div>

             <div style={{ marginTop: '10px' }}>
                <h1 className="brand-name">BAAN NOON SOLARCELL</h1>
                <p className="brand-subtitle">{t(lang, ui.brandSubtitle)}</p>
              </div>
            </div>
            <nav className="nav-buttons">
              {navItems.map((item) => ( <button key={item.id} className={!detailPage && activeSection === item.id ? 'active' : ''} onClick={() => goToSection(item.id)} type="button">{item.label}</button> ))}
            </nav>
            <div className="topbar-tools">
              <div style={{ display: 'flex', gap: '12px', fontWeight: 'bold', fontSize: '15px' }}>
                <span style={{ cursor: 'pointer', color: lang === 'th' ? 'var(--primary)' : 'gray' }} onClick={() => setLang('th')}>TH</span>
                <span style={{ color: '#ccc' }}>|</span>
                <span style={{ cursor: 'pointer', color: lang === 'en' ? 'var(--primary)' : 'gray' }} onClick={() => setLang('en')}>EN</span>
              </div>
              <a href="tel:0805692959" className="call-btn">{t(lang, ui.callNow)}</a>
            </div>
          </div>
        </header>

        {/* DETAIL VIEWS */}
        {detailPage?.type === 'about' ? (
          <main className="detail-page">
            <div className="detail-shell">
              <div className="detail-title-left">
                <span className="detail-badge-title">{t(lang, ui.nav.about)}</span>
                <h3>{t(lang, ui.aboutTitle)}</h3>
              </div>
              <div className="about-content-list">
                {aboutData.map((item, i) => (
                  <div key={i} className="about-item">
                    {item.type === 'text' ? <p className="about-text">{t(lang, item.content)}</p> : 
                    <div className="about-img-box"><img src={t(lang, item.content)} /><p>{t(lang, item.caption!)}</p></div>}
                  </div>
                ))}
              </div>
            </div>
          </main>

        ) : detailPage?.type === 'category' ? (
          <main className="detail-page">
            <div className="detail-shell">
              <div className="detail-title-left">
                 <span className="detail-badge-title">{t(lang, ui.nav.projects)}</span>
                 <h3>{detailPage.slug === 'maintenance' ? t(lang, ui.filterPM) : t(lang, ui.filterInstall)}</h3>
                 <p>{lang === 'th' ? 'เลือกชมผลงานที่ท่านสนใจเพื่อดูรูปภาพและรายละเอียดเพิ่มเติม' : 'Select a project to view details and gallery.'}</p>
              </div>
              
              <div className="content-grid cards-3">
                {projectsData.filter(p => p.category === detailPage.slug).map((project) => (
                  <article key={project.slug} className="content-card" onClick={() => openDetail('project', project.slug)}>
                    <div className="card-image-wrap"><img src={project.image} className="card-image" /></div>
                    <div className="card-body">
                      <h4 style={{marginTop:'10px'}}>{t(lang, project.title)}</h4>
                      <p style={{fontSize:'14px', marginTop:'8px'}}>{t(lang, project.description)}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </main>

        ) : detailPage?.type === 'project' ? (
  <main className="detail-page">
    <div className="detail-shell">
      <div className="detail-title-left">
        <span className="detail-badge-title">{t(lang, ui.nav.projects)}</span>
        <h3>{t(lang, currentProject?.title!)}</h3>
        <p>{t(lang, currentProject?.description!)}</p>
      </div>

      <section className="detail-hero">
        <div className="detail-image-box">
          <img src={currentProject?.image} className="detail-main-image" />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="detail-panel">
            <h3>{t(lang, ui.detailHighlights)}</h3>
            <p style={{ whiteSpace: 'pre-line', lineHeight: '1.8', margin: 0, color: 'var(--text)' }}>
              {t(lang, currentProject?.highlights!) || (lang === 'th' ? 'ยังไม่มีข้อมูลจุดเด่น' : 'No highlights available yet')}
            </p>
          </div>

          <div className="detail-panel">
            <h3>{t(lang, ui.detailSuitable)}</h3>
            <p style={{ whiteSpace: 'pre-line', lineHeight: '1.8', margin: 0, color: 'var(--text)' }}>
              {t(lang, currentProject?.suitable!) || (lang === 'th' ? 'ยังไม่มีข้อมูลความเหมาะสม' : 'No suitability information yet')}
            </p>
          </div>
        </div>
      </section>

      <h3 className="gallery-header">{t(lang, ui.galleryTitle)}</h3>
      <div className="gallery-grid">
        {projectGallery.map((img, i) => (
          <div key={i} className="gallery-card">
            <img src={img.image_url} className="gallery-img" />
            <p className="gallery-caption">{t(lang, img.caption)}</p>
          </div>
        ))}
      </div>
    </div>
  </main>

        ) : detailPage?.type === 'service' || detailPage?.type === 'article' ? (
          <main className="detail-page">
            <div className="detail-shell">
              <div className="detail-title-left">
                <span className="detail-badge-title">{detailPage.type === 'service' ? t(lang, ui.nav.services) : t(lang, ui.nav.articles)}</span>
                <h3>{t(lang, standardDetailContent?.title!)}</h3>
                <p>{t(lang, standardDetailContent?.description!)}</p>
              </div>
              <section className="detail-hero">
                <div className="detail-image-box"><img src={standardDetailContent?.image} className="detail-main-image" /></div>
                <div style={{display:'flex', flexDirection:'column', gap:'24px'}}>
                  <div className="detail-panel">
                    <h3>{t(lang, ui.detailHighlights)}</h3>
                    <p style={{whiteSpace:'pre-line', lineHeight:'1.8', margin:0, color:'var(--text)'}}>
                      {t(lang, standardDetailContent?.highlights!) || (lang === 'th' ? 'ดูข้อมูลเพิ่มเติมได้ในรูปภาพ' : 'See image for more details')}
                    </p>
                  </div>
                  <div className="detail-panel">
                    <h3>{t(lang, ui.detailSuitable)}</h3>
                    <p style={{whiteSpace:'pre-line', lineHeight:'1.8', margin:0, color:'var(--text)'}}>
                      {t(lang, standardDetailContent?.suitable!) || t(lang, ui.detailSuitableText)}
                    </p>
                  </div>
                </div>
              </section>
              
              {detailPage.type === 'service' && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '40px' }}>
                  <button className="primary-btn footer-cta-btn" onClick={() => setQuoteOpen(true)}>
                    {t(lang, ui.ctaCallback)}
                  </button>
                </div>
              )}
            </div>
          </main>
        ) : (
          /* MAIN HOMEPAGE */
          <>
            <main id="home" className="section-anchor" style={{ position: 'relative', minHeight: '85vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', textAlign: 'center', padding: '60px 20px', marginTop: '-1px', overflow: 'hidden' }}>
              {heroData.type === 'video' ? ( <video autoPlay loop muted playsInline style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: -2 }}><source src={heroData.url} type="video/mp4" /></video>
              ) : ( <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', backgroundImage: `url(${heroData.url})`, backgroundSize: 'cover', backgroundPosition: 'center', zIndex: -2 }} /> )}
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'linear-gradient(to bottom, rgba(15, 30, 50, 0.75) 0%, rgba(10, 20, 35, 0.9) 100%)', zIndex: -1 }} />
              <div style={{ maxWidth: '800px', zIndex: 1 }}>
                <h2 style={{ fontSize: 'clamp(36px, 5vw, 64px)', lineHeight: 1.15, marginBottom: '24px', color: 'white' }}>
                  <Target size={36} color="#16a34a" style={{ verticalAlign: 'middle', marginRight: '16px', marginBottom: '8px' }} />
                  {t(lang, ui.heroTitle)}
                </h2>
                <p style={{ fontSize: 'clamp(16px, 2vw, 20px)', lineHeight: 1.6, opacity: 0.95, marginBottom: '40px' }}>{t(lang, ui.heroDesc)}</p>
                <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button className="primary-btn" onClick={() => setQuoteOpen(true)} type="button">{t(lang, ui.ctaQuote)}</button>
                  <button className="secondary-btn" onClick={() => goToSection('services')} type="button" style={{ background: 'transparent', color: 'white', borderColor: 'rgba(255,255,255,0.5)' }}>{t(lang, ui.ctaServices)}</button>
                </div>
              </div>
            </main>

            <section id="services" className="services-section section-anchor" style={{ paddingTop: '80px' }}>
              <div className="section-heading"><h3>{t(lang, ui.servicesTitle)}</h3><p>{t(lang, ui.servicesDesc)}</p></div>
              <div className="content-grid cards-4">
                {servicesData.map((service) => (
                  <article key={service.slug} className="content-card" onClick={() => openDetail('service', service.slug)}>
                    <div className="card-image-wrap"><img src={service.image} className="card-image" style={{ height: '200px' }} /></div>
                    <div className="card-body">
                      <h4 style={{ fontSize: '18px', color: 'var(--primary)', marginTop: '0', marginBottom: '8px' }}>{t(lang, service.title)}</h4>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="equipment-section section-anchor" style={{ background: 'var(--bg-soft)', paddingTop: '64px', paddingBottom: '64px', overflow: 'hidden', marginTop: '60px' }}>
              <div className="section-heading"><h3>{t(lang, ui.equipmentTitle)}</h3><p>{t(lang, ui.equipmentDesc)}</p></div>
              {brandsData.length > 0 && (
                <div className="marquee-container" style={{marginTop:'40px'}}>
                  <div className="marquee-track">{brandsData.map((brand, index) => ( <div key={index} className="brand-logo-box" title={brand.name}><img src={brand.url} alt={brand.name} /></div> ))}</div>
                </div>
              )}
            </section>

            {/* ชั้นที่ 1: หน้าหลักแสดง 2 กล่องใหญ่ */}
            <section id="projects" className="projects-section section-anchor" style={{ paddingTop: '80px' }}>
              <div className="section-heading">
                <h3>{t(lang, ui.nav.projects)}</h3><p>{t(lang, ui.projectsTitle)}</p>
              </div>
              <div className="content-grid cards-2">
                <article className="content-card" onClick={() => openDetail('category', 'maintenance')}>
                  <div className="card-image-wrap">
                    <img src={projectsData.find(p => p.category === 'maintenance')?.image || heroData.url} className="card-image" style={{ height: '280px' }} />
                  </div>
                  <div className="card-body" style={{ textAlign: 'center', justifyContent: 'center' }}>
                    <h4 style={{ fontSize: '24px', margin: '0 0 8px', color: 'var(--primary)' }}>{t(lang, ui.filterPM)}</h4>
                    <p style={{ color: 'var(--muted)', fontSize: '15px' }}>{lang === 'th' ? 'คลิกเพื่อดูผลงานทั้งหมด' : 'View all projects'}</p>
                  </div>
                </article>

                <article className="content-card" onClick={() => openDetail('category', 'installation')}>
                  <div className="card-image-wrap">
                    <img src={projectsData.find(p => p.category === 'installation')?.image || heroData.url} className="card-image" style={{ height: '280px' }} />
                  </div>
                  <div className="card-body" style={{ textAlign: 'center', justifyContent: 'center' }}>
                    <h4 style={{ fontSize: '24px', margin: '0 0 8px', color: 'var(--primary)' }}>{t(lang, ui.filterInstall)}</h4>
                    <p style={{ color: 'var(--muted)', fontSize: '15px' }}>{lang === 'th' ? 'คลิกเพื่อดูผลงานทั้งหมด' : 'View all projects'}</p>
                  </div>
                </article>
              </div>
            </section>

            <section id="articles" className="news-section section-anchor" style={{ paddingTop: '80px' }}>
              <div className="section-heading"><h3>{t(lang, ui.articlesTitle)}</h3><p>{t(lang, ui.articlesDesc)}</p></div>
              <div className="content-grid cards-3">
                {articlesData.map((article) => (
                  <article key={article.slug} className="content-card" onClick={() => openDetail('article', article.slug)}>
                    <div className="card-image-wrap"><img src={article.image} className="card-image" /></div>
                    <div className="card-body"><h4 style={{ marginTop: '0' }}>{t(lang, article.title)}</h4></div>
                  </article>
                ))}
              </div>
            </section>

            <section id="contact" className="section-anchor" style={{ padding: '100px 20px', background: 'linear-gradient(135deg, var(--primary), #0a2440)', color: 'white', textAlign: 'center', marginTop: '80px' }}>
              <div style={{ maxWidth: '680px', margin: '0 auto' }}>
                <h3 style={{ fontSize: 'clamp(28px, 4vw, 42px)', lineHeight: 1.2, marginBottom: '16px', color: 'white' }}>{lang === 'th' ? 'พร้อมให้เราดูแลโครงการของคุณ' : 'Ready to start your project with us'}</h3>
                <p style={{ fontSize: 'clamp(16px, 2vw, 18px)', opacity: 0.85, marginBottom: '40px', lineHeight: 1.6 }}>{lang === 'th' ? 'ปรึกษาปัญหาฟรี หรือขอใบเสนอราคาเพื่อประเมินค่าใช้จ่ายเบื้องต้นโดยทีมวิศวกรผู้เชี่ยวชาญ' : 'Get free consultation or request a preliminary quote.'}</p>
                <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button className="primary-btn footer-cta-btn" onClick={() => setQuoteOpen(true)} type="button">{t(lang, ui.ctaQuote)}</button>
                  <button className="secondary-btn footer-cta-btn line" onClick={() => window.open(lineLink, '_blank', 'noopener,noreferrer')} type="button">{lang === 'th' ? 'คุยกับเราผ่าน LINE' : 'Chat on LINE'}</button>
                </div>
              </div>
            </section>
          </>
        )}

        <footer className="site-footer">
          <div className="footer-content">
            <div className="footer-brand">
              <img src="/logo.png" alt="BAAN NOON SOLARCELL" className="footer-logo" style={{ width: '80px', height: '80px' }} />
              <div style={{ transform: 'translateY(18px)' }}>
                <h3>BAAN NOON SOLARCELL Co. Ltd.</h3>
                <p>{t(lang, ui.footerDesc)}</p>
              </div>
            </div>
            <div className="footer-links"><h4>{t(lang, ui.footerMenu)}</h4>{navItems.map((item) => (<button key={item.id} onClick={() => goToSection(item.id)} type="button" style={{ color: 'white', display: 'block', marginBottom: '8px', cursor: 'pointer', background:'none', border:'none', padding:0 }}>{item.label}</button>))}</div>
            <div className="footer-info"><h4>{t(lang, ui.contactTitle)}</h4><p><strong>{t(lang, ui.phone)}:</strong> 080-569-2959</p><p><strong>{t(lang, ui.email)}:</strong> baannoongreen@gmail.com</p><p><strong>{t(lang, ui.lineOfficial)}:</strong> @304sstkn</p><p><strong>{t(lang, ui.taxId)}:</strong> 0105567150376</p></div>
          </div>
          <div className="footer-bottom">{t(lang, ui.footerRights)}</div>
        </footer>

        {/* MODAL FORM */}
        {quoteOpen && (
          <div className="modal-overlay" onClick={() => setQuoteOpen(false)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><div><h3>{t(lang, ui.quoteTitle)}</h3><p>{t(lang, ui.quoteDesc)}</p></div><button className="close-btn" onClick={() => setQuoteOpen(false)} type="button">✕</button></div>
              <div className="quote-form">
                <input type="text" name="fullName" placeholder={t(lang, ui.formName)} value={quoteForm.fullName} onChange={handleFormChange} />
                <input type="text" name="company" placeholder={t(lang, ui.formCompany)} value={quoteForm.company} onChange={handleFormChange} />
                <input type="text" name="phone" placeholder={t(lang, ui.formPhone)} value={quoteForm.phone} onChange={handleFormChange} />
                <input type="email" name="email" placeholder={t(lang, ui.formEmail)} value={quoteForm.email} onChange={handleFormChange} />
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                  <select value={serviceType} onChange={(e) => setServiceType(e.target.value)}><option value="">{t(lang, ui.formService)}</option>{serviceDropdownOptions.map((service) => (<option key={service.key} value={service.key}>{t(lang, service)}</option>))}</select>
                  <select value={systemSize} onChange={(e) => setSystemSize(e.target.value)}><option value="">{t(lang, ui.formSystem)}</option>{systemSizeOptions.map((option) => (<option key={option.en} value={t(lang, option)}>{t(lang, option)}</option>))}</select>
                </div>
                
                {serviceType === 'cleaning' && isResidentialSelected && (
                  <div style={{ display: 'flex', justifyContent: 'flex-start', marginTop: '-4px', marginBottom: '4px' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px', color: 'var(--primary)', background: 'var(--bg-soft)', padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--line-strong)' }}>
                      <input type="checkbox" checked={addPmCheck} onChange={(e) => setAddPmCheck(e.target.checked)} style={{ width: '20px', height: '20px' }} />
                      <span style={{lineHeight: '1.4'}}>{t(lang, ui.formAddPm)}</span>
                    </label>
                  </div>
                )}
                <textarea rows={4} name="details" placeholder={t(lang, ui.formDetails)} value={quoteForm.details} onChange={handleFormChange} />
                {quoteError && <div className="error-message" style={{color:'red'}}>{quoteError}</div>}
                {quoteSuccess && <div className="success-message" style={{color:'green'}}>{t(lang, ui.formSuccess)}</div>}
                <div className="modal-actions" style={{display:'flex', gap:'10px', marginTop:'10px'}}>
                  <button className="secondary-btn" onClick={() => setQuoteOpen(false)} type="button" disabled={isSubmitting}>{t(lang, ui.formClose)}</button>
                  <button className="primary-btn" onClick={handleQuoteSubmit} type="button" disabled={isSubmitting} style={{ background: 'var(--primary)', border: 'none' }}>{isSubmitting ? t(lang, ui.formSubmitting) : t(lang, ui.formSubmit)}</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <button className="line-float-btn" onClick={() => setLineOpen(!lineOpen)} aria-label="Open LINE" type="button" style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 9999, background: 'transparent', border: 'none', cursor: 'pointer' }}><img src="/line-icon.png" alt="LINE" style={{ width: '60px', height: '60px', filter: 'drop-shadow(0px 4px 6px rgba(0,0,0,0.2))' }} /></button>

      {lineOpen && (
        <div className="line-float-popup" style={{ position: 'fixed', bottom: '90px', right: '20px', background: 'white', padding: '16px', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)', zIndex: 9999, width: '250px', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}><h4 style={{ margin: 0, color: '#00B900', fontSize: '16px' }}>{t(lang, ui.linePopupTitle)}</h4><button onClick={() => setLineOpen(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '18px' }}>✕</button></div>
          <p style={{ fontSize: '14px', color: 'gray', marginBottom: '12px' }}>{t(lang, ui.linePopupDesc)}</p>
          <img src="/line-qr.png" alt="LINE QR" style={{ width: '120px', height: '120px', margin: '0 auto 12px', display: 'block' }} />
          <a href={lineLink} target="_blank" rel="noreferrer" style={{ display: 'block', background: '#00B900', color: 'white', padding: '10px', borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold' }}>{t(lang, ui.lineOpen)}</a>
        </div>
      )}
    </div>
  );
}
