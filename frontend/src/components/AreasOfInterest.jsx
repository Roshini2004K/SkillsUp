import { useEffect, useRef, useState } from "react";
import "./AreasOfInterest.css";

/* ---------- data + illustrations (copy exactly, do not edit) ---------- */

var AR = '<path d="M5 12h14M13 6l6 6-6 6"/>', W = "#fff", L = "#B9A4FF", A = "#F59E0B", G = 'class="aoi-gl"';
function nn() { var Y = [[50, 100, 150], [35, 80, 120, 165], [75, 125]], X = [70, 180, 290], s = ""; for (var i = 0; i < 2; i++)Y[i].forEach(function (a) { Y[i + 1].forEach(function (b) { s += '<line class="aoi-sg" x1="' + X[i] + '" y1="' + a + '" x2="' + X[i + 1] + '" y2="' + b + '" stroke="' + L + '" stroke-width="1.5"/>' }) }); Y.forEach(function (l, i) { l.forEach(function (y, j) { s += '<circle class="aoi-pu" style="animation-delay:' + (i * .3 + j * .15) + 's" cx="' + X[i] + '" cy="' + y + '" r="' + (i == 2 ? 12 : 8) + '" fill="' + (i == 2 ? A : W) + '"/>' }) }); return s }
var S = [
    '<rect ' + G + ' x="40" y="20" width="280" height="170" rx="18"/><rect class="aoi-gr" style="--d:.1s" x="72" y="120" width="30" height="50" rx="6" fill="' + L + '"/><rect class="aoi-gr" style="--d:.25s" x="122" y="100" width="30" height="70" rx="6" fill="' + L + '"/><rect class="aoi-gr" style="--d:.4s" x="172" y="80" width="30" height="90" rx="6" fill="' + L + '"/><rect class="aoi-gr" style="--d:.55s" x="222" y="55" width="30" height="115" rx="6" fill="' + A + '"/><path class="aoi-dr" pathLength="1" d="M87 105 137 85 187 65 237 38" stroke="' + W + '" stroke-width="3" fill="none" stroke-linecap="round"/><circle class="aoi-pu" cx="237" cy="38" r="7" fill="' + W + '"/><g class="aoi-fl"><rect ' + G + ' x="268" y="70" width="76" height="44" rx="12"/><circle cx="288" cy="92" r="9" fill="' + W + '"/><rect x="304" y="86" width="30" height="6" rx="3" fill="' + W + '"/></g>',
    '<rect ' + G + ' x="40" y="24" width="250" height="160" rx="16"/><path d="M40 54h250" stroke="rgba(255,255,255,.25)"/><circle cx="58" cy="39" r="4" fill="' + A + '"/><circle cx="72" cy="39" r="4" fill="' + L + '"/><circle cx="86" cy="39" r="4" fill="' + W + '"/><rect class="aoi-gx" style="--d:.2s" x="62" y="76" width="120" height="9" rx="4" fill="' + W + '"/><rect class="aoi-gx" style="--d:.5s" x="82" y="98" width="160" height="9" rx="4" fill="' + L + '"/><rect class="aoi-gx" style="--d:.8s" x="82" y="120" width="100" height="9" rx="4" fill="' + W + '"/><rect class="aoi-gx" style="--d:1.1s" x="62" y="142" width="70" height="9" rx="4" fill="' + L + '"/><rect class="aoi-bl" x="140" y="140" width="9" height="13" fill="' + A + '"/><g class="aoi-fl"><path d="M262 92a18 18 0 0 1 34-7 16 16 0 0 1 3 31h-37a14 14 0 0 1 0-24z" fill="' + L + '"/><path d="M280 108V92m-6 6 6-6 6 6" stroke="#2A1270" stroke-width="3" fill="none" stroke-linecap="round"/></g>',
    nn(),
    '<rect ' + G + ' x="40" y="20" width="280" height="170" rx="18"/><path class="aoi-fl" d="M60 150 110 118 150 132 200 88 250 102 300 52V170H60z" fill="rgba(185,164,255,.22)"/><path class="aoi-dr" pathLength="1" d="M60 150 110 118 150 132 200 88 250 102 300 52" stroke="' + W + '" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g class="aoi-gr" style="--d:.9s"><path d="M120 60v50M120 72h0" stroke="' + L + '" stroke-width="2"/><rect x="113" y="72" width="14" height="24" rx="3" fill="' + L + '"/></g><g class="aoi-gr" style="--d:1.1s"><path d="M215 55v40" stroke="' + A + '" stroke-width="2"/><rect x="208" y="64" width="14" height="22" rx="3" fill="' + A + '"/></g><g class="aoi-up"><circle cx="318" cy="64" r="16" fill="' + A + '"/><text x="318" y="70" text-anchor="middle" font-size="17" font-weight="700" fill="#1B1200">$</text></g>',
    '<g class="aoi-fl"><path d="M60 95v36h34l50 36V59L94 95z" fill="' + W + '"/><rect x="92" y="131" width="16" height="34" rx="4" fill="' + L + '"/></g><path class="aoi-wv" style="--d:0s" d="M165 98a24 24 0 0 1 0 42" stroke="' + A + '" stroke-width="4" fill="none" stroke-linecap="round"/><path class="aoi-wv" style="--d:.35s" d="M180 82a44 44 0 0 1 0 74" stroke="' + A + '" stroke-width="4" fill="none" stroke-linecap="round"/><path class="aoi-wv" style="--d:.7s" d="M195 66a64 64 0 0 1 0 106" stroke="' + A + '" stroke-width="4" fill="none" stroke-linecap="round"/><g class="aoi-pp" style="--d:.5s"><rect ' + G + ' x="240" y="30" width="96" height="40" rx="14"/><rect x="254" y="46" width="58" height="7" rx="3" fill="' + W + '"/></g><g class="aoi-pp" style="--d:.9s"><rect x="256" y="130" width="86" height="40" rx="14" fill="' + A + '"/><rect x="270" y="146" width="50" height="7" rx="3" fill="#1B1200"/></g>',
    '<rect ' + G + ' x="40" y="20" width="230" height="170" rx="18"/><path class="aoi-dr" pathLength="1" d="M70 150C100 40 170 40 190 120S240 150 245 70" stroke="' + W + '" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M70 150 100 70M190 120l25-35" stroke="' + L + '" stroke-width="1.5" stroke-dasharray="3 4"/><rect class="aoi-pu" x="66" y="146" width="9" height="9" fill="' + A + '"/><rect class="aoi-pu" x="186" y="116" width="9" height="9" fill="' + A + '"/><rect class="aoi-pu" x="241" y="66" width="9" height="9" fill="' + A + '"/><circle class="aoi-pp" style="--d:.3s" cx="302" cy="50" r="16" fill="' + A + '"/><circle class="aoi-pp" style="--d:.5s" cx="302" cy="96" r="16" fill="' + L + '"/><circle class="aoi-pp" style="--d:.7s" cx="302" cy="142" r="16" fill="' + W + '"/><path class="aoi-cu" d="M0 0v18l5-4 4 9 3-1-4-9h7z" fill="' + W + '" stroke="#2A1270"/>',
    '<g class="aoi-sp" style="--t:9s"><circle cx="130" cy="105" r="38" fill="none" stroke="' + W + '" stroke-width="14" stroke-dasharray="10 9.9"/><circle cx="130" cy="105" r="27" fill="#3B1B8F" stroke="' + W + '" stroke-width="3"/><circle cx="130" cy="105" r="8" fill="' + A + '"/></g><g class="aoi-sp aoi-r" style="--t:6.5s"><circle cx="205" cy="68" r="26" fill="none" stroke="' + L + '" stroke-width="12" stroke-dasharray="10 10.4"/><circle cx="205" cy="68" r="18" fill="#3B1B8F" stroke="' + L + '" stroke-width="3"/><circle cx="205" cy="68" r="6" fill="' + W + '"/></g><circle class="aoi-pu" cx="305" cy="46" r="17" fill="' + A + '"/><circle class="aoi-sp" style="--t:12s" cx="305" cy="46" r="27" fill="none" stroke="' + A + '" stroke-width="4" stroke-dasharray="4 9"/><path class="aoi-sg" d="M40 178H320" stroke="' + L + '" stroke-width="3"/><rect ' + G + ' x="248" y="100" width="84" height="50" rx="12"/><path class="aoi-dl" pathLength="1" d="M258 132l14-16 12 10 16-20 14 12" stroke="' + A + '" stroke-width="3" fill="none" stroke-linecap="round"/>',
    '<rect ' + G + ' x="40" y="20" width="280" height="170" rx="18"/><path class="aoi-dl" pathLength="1" d="M56 120H116L132 76 154 164 172 104 184 120H304" stroke="' + W + '" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g class="aoi-pu"><circle cx="290" cy="56" r="22" fill="' + A + '"/><path d="M290 45v22M279 56h22" stroke="#1B1200" stroke-width="4.5" stroke-linecap="round"/></g><g class="aoi-fl"><rect ' + G + ' x="58" y="36" width="86" height="32" rx="10"/><circle cx="76" cy="52" r="6" fill="' + L + '"/><rect x="90" y="48" width="42" height="7" rx="3" fill="' + W + '"/></g>',
    '<rect ' + G + ' x="44" y="30" width="210" height="140" rx="16"/><circle class="aoi-pu" cx="149" cy="92" r="26" fill="' + A + '"/><path d="M141 78v28l23-14z" fill="#1B1200"/><rect x="66" y="140" width="166" height="7" rx="3" fill="rgba(255,255,255,.2)"/><rect class="aoi-gxl" x="66" y="140" width="110" height="7" rx="3" fill="' + L + '"/><g class="aoi-fl"><path d="M262 78l38-18 38 18-38 18z" fill="' + W + '"/><path d="M274 88v18c0 6 11 10 26 10s26-4 26-10V88" fill="' + L + '"/><path d="M336 80v26" stroke="' + A + '" stroke-width="3"/></g><g class="aoi-pp" style="--d:.6s"><circle cx="300" cy="150" r="14" fill="' + A + '"/><path d="M293 150l5 5 9-10" stroke="#1B1200" stroke-width="3" fill="none" stroke-linecap="round"/></g>',
    '<path d="M180 40V164M128 168H232" stroke="' + W + '" stroke-width="6" stroke-linecap="round"/><g class="aoi-rk"><path d="M84 58H276" stroke="' + W + '" stroke-width="6" stroke-linecap="round"/><path d="M96 58 76 112M96 58l20 54M264 58l-20 54M264 58l20 54" stroke="' + L + '" stroke-width="2"/><path d="M62 112a34 22 0 0 0 68 0z" fill="' + L + '"/><path d="M230 112a34 22 0 0 0 68 0z" fill="' + A + '"/></g><circle class="aoi-pu" cx="180" cy="40" r="9" fill="' + A + '"/><g class="aoi-fl"><rect ' + G + ' x="270" y="140" width="64" height="48" rx="10"/><rect x="282" y="152" width="40" height="5" rx="2" fill="' + W + '"/><rect x="282" y="164" width="28" height="5" rx="2" fill="' + L + '"/></g>'];
var D = [
    ["Business and Management", "Develop leadership, global operations, and strategic project management capabilities.", '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'],
    ["Technology and Computer Science", "Build practical expertise in computer science, cloud systems, and full-stack engineering.", '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M10 8l-2 2 2 2M14 8l2 2-2 2"/>'],
    ["Artificial Intelligence and Data Science", "Master applied machine learning, generative AI, and decision analytics.", '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'],
    ["Finance and Accounting", "Strengthen your foundation in corporate accounting, auditing, and investment risk analysis.", '<path d="M4 20h16M7 16v-4M12 16v-7M17 16v-5M4 8l5-4 4 3 6-5"/>'],
    ["Marketing and Communication", "Develop expertise in digital media, strategic communication, and growth analytics.", '<path d="M3 11v2a1 1 0 0 0 1 1h3l8 4V6L7 10H4a1 1 0 0 0-1 1zM19 9a4 4 0 0 1 0 6"/>'],
    ["Design and Creative Studies", "Create user-centred digital products, UX/UI systems, and visual brand motion.", '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'],
    ["Engineering and Technology", "Advance analytical problem-solving across industrial automation, IoT, and renewable energy.", '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'],
    ["Healthcare and Life Sciences", "Prepare for roles in healthcare management, clinical informatics, and public health.", '<path d="M3 12h4l2-5 4 10 2-5h6"/>'],
    ["Education and Teaching", "Lead modern learning with digital pedagogy, curriculum design, and EdTech.", '<path d="M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>'],
    ["Law and Professional Studies", "Build knowledge in legal frameworks, compliance, and professional practice.", '<path d="M12 3v18M6 21h12M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>']];
var P = [{ a: "#2563EB", d1: "#0B2A6B", d2: "#07163D", gl: "#2563EB", lt: "#93C5FD", ac: "#FBBF24" }, { a: "#4F46E5", d1: "#312E81", d2: "#151245", gl: "#4F46E5", lt: "#A5B4FC", ac: "#22D3EE" }, { a: "#7C3AED", d1: "#5B21B6", d2: "#2A0E5E", gl: "#A855F7", lt: "#D8B4FE", ac: "#F472B6" }, { a: "#059669", d1: "#065F46", d2: "#022C22", gl: "#10B981", lt: "#6EE7B7", ac: "#FBBF24" }, { a: "#E11D48", d1: "#BE123C", d2: "#4C0519", gl: "#FB7185", lt: "#FDA4AF", ac: "#FBBF24" }, { a: "#C026D3", d1: "#A21CAF", d2: "#4A044E", gl: "#E879F9", lt: "#F5D0FE", ac: "#FB923C" }, { a: "#475569", d1: "#334155", d2: "#0F172A", gl: "#F97316", lt: "#CBD5E1", ac: "#F97316" }, { a: "#0D9488", d1: "#0F766E", d2: "#042F2E", gl: "#2DD4BF", lt: "#99F6E4", ac: "#FB7185" }, { a: "#D97706", d1: "#B45309", d2: "#451A03", gl: "#FBBF24", lt: "#FDE68A", ac: "#38BDF8" }, { a: "#B91C1C", d1: "#7F1D1D", d2: "#2B0808", gl: "#DC2626", lt: "#FCA5A5", ac: "#FBBF24" }];
var st = function (i) { var p = P[i]; return "--a:" + p.a + ";--b:" + p.d1 + ";--c:" + p.ac + ";--ac:" + p.ac };

const pl = (s) => s.replace(/<(path|rect|circle)/g, '<$1 pathLength="1"');
const Svg = ({ d, cls }) => (
    <svg className={cls} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />
);

/* items (optional): [{ title, description, href }] in the same order, to reuse your existing data and routes */
export default function AreasOfInterest({ items }) {
    const [cur, setCur] = useState(0);
    const [paused, setPaused] = useState(false);
    const panelRef = useRef(null);
    const list = D.map((d, i) => {
        const it = (items && items[i]) || {};
        return { title: it.title || d[0], desc: it.description || d[1], href: it.href || "#", icon: pl(d[2]) };
    });

    useEffect(() => {
        if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const t = setTimeout(() => setCur((c) => (c + 1) % list.length), 5500);
        return () => clearTimeout(t);
    }, [cur, paused, list.length]);

    const p = P[cur];
    const scene = S[cur]
        .replace(/#B9A4FF/g, p.lt).replace(/#F59E0B/g, p.ac)
        .replace(/#3B1B8F/g, p.d1).replace(/#2A1270/g, p.d2)
        .replace(/rgba\(185,164,255,\.22\)/g, p.lt + "38");

    const tilt = (e) => {
        const el = panelRef.current, s = el && el.querySelector(".aoi-sc");
        if (!s) return;
        const r = el.getBoundingClientRect();
        s.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 10 + "deg");
        s.style.setProperty("--rx", ((e.clientY - r.top) / r.height - 0.5) * -8 + "deg");
    };
    const untilt = () => {
        const s = panelRef.current && panelRef.current.querySelector(".aoi-sc");
        if (s) { s.style.setProperty("--ry", "0deg"); s.style.setProperty("--rx", "0deg"); }
    };
    const onKey = (e, i) => {
        const n = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
        if (!n) return;
        e.preventDefault();
        const k = (i + n + list.length) % list.length;
        setCur(k);
        e.currentTarget.closest("ul").querySelectorAll("button")[k].focus();
    };

    return (
        <div className="aoi aoi-grid" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <ul className="aoi-list">
                {list.map((d, i) => (
                    <li key={d.title} style={{ "--a": P[i].a, "--b": P[i].d1, "--c": P[i].ac, "--ac": P[i].ac }}>
                        <button
                            className={"aoi-row" + (i === cur ? " aoi-on" : "")}
                            onMouseEnter={() => window.innerWidth > 980 && setCur(i)}
                            onFocus={() => setCur(i)}
                            onClick={() => { setCur(i); setPaused(true); }}
                            onKeyDown={(e) => onKey(e, i)}
                        >
                            <span className="aoi-ico"><Svg d={d.icon} /></span>
                            {d.title}
                            <Svg cls="aoi-ch" d={AR} />
                        </button>
                        <div className="aoi-dt">
                            <p>{d.desc}</p>
                            <a className="aoi-cta" href={d.href} aria-label={"Explore " + d.title}><Svg d={AR} /></a>
                        </div>
                    </li>
                ))}
            </ul>

            <aside
                ref={panelRef} className="aoi-pnl" aria-live="polite" onMouseMove={tilt} onMouseLeave={untilt}
                style={{ "--p1": p.d1, "--p2": p.d2, "--pg": p.gl, "--lt": p.lt, "--ac": p.ac }}
            >
                <div className="aoi-scn" key={"s" + cur}>
                    <svg className="aoi-sc" viewBox="0 0 360 210" aria-hidden="true" dangerouslySetInnerHTML={{ __html: scene }} />
                </div>
                <div className="aoi-bt" key={"t" + cur}>
                    <div>
                        <h3 className="aoi-h3">
                            {list[cur].title.split(" ").map((w, k) => (
                                <span className="aoi-w" key={k} style={{ "--d": k * 0.07 + "s" }}>{w}</span>
                            ))}
                        </h3>
                        <p>{list[cur].desc}</p>
                    </div>
                    <a className="aoi-cta" href={list[cur].href} aria-label={"Explore " + list[cur].title}><Svg d={AR} /></a>
                </div>
                <div key={"p" + cur + paused} className={"aoi-prog" + (paused ? "" : " aoi-run")} />
            </aside>
        </div>
    );
}