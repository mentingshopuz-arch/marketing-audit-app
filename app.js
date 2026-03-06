// Questionnaire Data
const questions = [
    {
        id: "industry",
        title: "Biznes yo'nalishingizni tanlang",
        type: "choice",
        options: [
            { id: "b2b", label: "B2B (Biznes uchun xizmatlar)", baseCpl: 3.5 },
            { id: "b2c-goods", label: "B2C (Ommaviy tovarlar)", baseCpl: 0.8 },
            { id: "b2c-services", label: "B2C (Xizmat ko'rsatish)", baseCpl: 1.5 },
            { id: "real-estate", label: "Ko'chmas mulk / Avto", baseCpl: 4.0 }
        ]
    },
    {
        id: "sales-channel",
        title: "Qanday sotuv kanallaridan foydalanasiz?",
        type: "choice",
        options: [
            { id: "social", label: "Ijtimoiy tarmoqlar (Direct/Messenger)" },
            { id: "website", label: "Veb-sayt / Landing Page / Ilova" },
            { id: "telegram", label: "Telegram Bot / Kanal" },
            { id: "offline", label: "Faqat oflayn do'kon" }
        ]
    },
    {
        id: "branding",
        title: "Ijtimoiy tarmoqlaringiz / Saytingiz holati (Upakovka)",
        type: "choice",
        options: [
            { id: "excellent", label: "Juda yaxshi, sifatli media va dizayn", cplModifier: 0.9 }, // 10% cheaper
            { id: "average", label: "O'rtacha, oddiy rasmlar/videolar", cplModifier: 1.0 },
            { id: "poor", label: "Yangi ochilgan / Yomon holatda", cplModifier: 1.4 } // 40% more expensive
        ]
    },
    {
        id: "crm",
        title: "CRM tizimi mavjudmi? (AmoCRM, Bitrix va h.k.)",
        type: "choice",
        options: [
            { id: "yes", label: "Ha, mavjud va ishlaydi", hasSystem: true },
            { id: "partial", label: "Qisman (Excel/Telegramda yozamiz)", hasSystem: false },
            { id: "no", label: "Yo'q, faqat xotira va bloknot", hasSystem: false }
        ]
    },
    {
        id: "sales-team",
        title: "Alohida sotuv bo'limi/menejerlari bormi?",
        type: "choice",
        options: [
            { id: "team", label: "Ha, tayyor tizimli bo'lim bor", convModifier: 0 },
            { id: "mix", label: "Qisman (menejer bor, o'zim aralashaman)", convModifier: -5 }, // -5% absolute conversion penalty
            { id: "solo", label: "Yo'q (faqat o'zim sotaman)", convModifier: -10 } // -10% absolute penalty
        ]
    },
    {
        id: "platform",
        title: "Asosiy reklama platformangiz?",
        type: "choice",
        options: [
            { id: "instagram", label: "Instagram / Facebook" },
            { id: "google", label: "Google Ads / SEO" },
            { id: "telegram", label: "Telegram kanallar/Ads" },
            { id: "tiktok", label: "TikTok" }
        ]
    },
    {
        id: "revenue-goal",
        title: "Oylik DAROMAD (yoki sof foyda) maqsadingiz?",
        type: "number",
        placeholder: "Masalan: 10000",
        prefix: "$"
    },
    {
        id: "aov",
        title: "O'rtacha chekingiz qancha (Bitta mijoz to'laydigan o'rtacha summa)?",
        type: "number",
        placeholder: "Masalan: 60",
        prefix: "$"
    },
    {
        id: "conversion",
        title: "Lidning xaridga aylanish (sotuv) konversiyasi necha foiz?",
        type: "number",
        placeholder: "Masalan: 30",
        suffix: "%",
        subtext: "Agar bilmasangiz, 20 deb yozing"
    }
];

// State
let currentStep = 0;
let answers = {};
let recommendations = [];

// DOM Elements
const quizContainer = document.getElementById('quiz-container');
const loaderContainer = document.getElementById('loader-container');
const resultContainer = document.getElementById('result-container');
const questionText = document.getElementById('question-text');
const stepIndicator = document.getElementById('step-indicator');
const optionsContainer = document.getElementById('options-container');
const inputContainer = document.getElementById('input-container');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const progressBar = document.getElementById('progress-bar');

// Initialize
function init() {
    renderStep();

    prevBtn.addEventListener('click', () => {
        if (currentStep > 0) {
            currentStep--;
            renderStep();
        }
    });

    nextBtn.addEventListener('click', () => {
        saveAnswer();
        if (currentStep < questions.length - 1) {
            currentStep++;
            renderStep();
        } else {
            calculateResults();
        }
    });

    document.getElementById('restart-btn').addEventListener('click', () => {
        currentStep = 0;
        answers = {};
        recommendations = [];
        resultContainer.classList.add('hidden');
        quizContainer.classList.remove('hidden');
        renderStep();
    });

    document.getElementById('download-btn').addEventListener('click', () => {
        const element = document.getElementById('result-container');
        const opt = {
            margin: 0.5,
            filename: 'Marketing_Audit_Hisoboti.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
        };
        html2pdf().set(opt).from(element).save();
    });
}

function renderStep() {
    quizContainer.classList.remove('fade-in');
    // Trigger reflow
    void quizContainer.offsetWidth;
    quizContainer.classList.add('fade-in');

    const q = questions[currentStep];
    questionText.textContent = q.title;
    stepIndicator.textContent = `${currentStep + 1} / ${questions.length}`;

    // Update Progress
    const progress = ((currentStep) / questions.length) * 100;
    progressBar.style.width = `${progress}%`;

    // Toggle Buttons
    prevBtn.classList.toggle('hidden', currentStep === 0);

    optionsContainer.innerHTML = '';
    inputContainer.innerHTML = '';

    if (q.type === 'choice') {
        optionsContainer.classList.remove('hidden');
        inputContainer.classList.add('hidden');
        nextBtn.disabled = !answers[q.id];

        q.options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = `option-btn ${answers[q.id]?.id === opt.id ? 'selected' : ''}`;
            btn.innerHTML = `<span>${opt.label}</span>`;
            if (answers[q.id]?.id === opt.id) {
                // Add a checkmark visual
                btn.innerHTML += `<span style="color:var(--primary-color)">✓</span>`;
            }

            btn.addEventListener('click', () => {
                answers[q.id] = opt;
                nextBtn.disabled = false;
                // Auto advance on click
                saveAnswer();
                setTimeout(() => nextBtn.click(), 300);
            });
            optionsContainer.appendChild(btn);
        });
    } else if (q.type === 'number') {
        optionsContainer.classList.add('hidden');
        inputContainer.classList.remove('hidden');

        let html = '<div class="input-group">';
        if (q.prefix) html += `<span class="input-prefix">${q.prefix}</span>`;

        const cssClass = `number-input ${q.suffix ? 'has-suffix' : ''}`;
        const val = answers[q.id] || '';
        html += `<input type="number" id="num-input" class="${cssClass}" placeholder="${q.placeholder}" value="${val}" autofocus>`;

        if (q.suffix) html += `<span class="input-suffix">${q.suffix}</span>`;
        html += '</div>';

        if (q.subtext) {
            html += `<p style="color:var(--text-secondary); font-size: 0.85rem; margin-top:8px">${q.subtext}</p>`;
        }

        inputContainer.innerHTML = html;

        const inputEl = document.getElementById('num-input');
        nextBtn.disabled = !inputEl.value;

        inputEl.addEventListener('input', (e) => {
            nextBtn.disabled = !e.target.value || e.target.value <= 0;
            answers[q.id] = parseFloat(e.target.value);
        });

        inputEl.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && inputEl.value > 0) {
                nextBtn.click();
            }
        });
    }
}

function saveAnswer() {
    const q = questions[currentStep];
    if (q.type === 'number') {
        const inputEl = document.getElementById('num-input');
        answers[q.id] = parseFloat(inputEl.value);
    }
}

function calculateResults() {
    quizContainer.classList.add('hidden');
    loaderContainer.classList.remove('hidden');
    progressBar.style.width = '100%';

    // Simulate analysis delay
    setTimeout(() => {
        loaderContainer.classList.add('hidden');
        generateReport();
        resultContainer.classList.remove('hidden');
    }, 2000);
}

function generateReport() {
    recommendations = [];
    const fms = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
    const fmn = new Intl.NumberFormat('en-US');

    const revGoal = answers['revenue-goal'];
    const aov = answers['aov'];
    let baseConv = answers['conversion'];

    const industryInfo = answers['industry'];
    const brandingInfo = answers['branding'];
    const crmInfo = answers['crm'];
    const salesInfo = answers['sales-team'];

    // 1. CPL Calculation
    let cpl = industryInfo.baseCpl;
    cpl = cpl * brandingInfo.cplModifier;

    if (brandingInfo.id === 'poor') {
        recommendations.push({
            title: "Trafik narxi qimmatlashi (Upakovka)",
            desc: "Ijtimoiy tarmoqlar upakovkasi yomonligi sababli bitta ishonchli lid narxi 40% ga qimmatlashyapti. SMM xizmati va brending dizayniga e'tibor qaratish kerak.",
            type: "warning-step"
        });
    }

    // 2. Conversion & Penalty Calculation
    let penaltyConv = baseConv + salesInfo.convModifier;
    if (penaltyConv <= 0) penaltyConv = 1;

    let lostRevenue = 0;

    // 3. Funnel logic
    const reqClients = Math.ceil(revGoal / aov);
    const reqLeads = Math.ceil(reqClients / (penaltyConv / 100));

    // Calculate potential lost revenue due to missing sales team
    if (salesInfo.id !== 'team') {
        let potentialClients = Math.floor(reqLeads * (baseConv / 100));
        let lostClients = potentialClients - reqClients;
        if (lostClients > 0) {
            lostRevenue = lostClients * aov;
        }
        recommendations.push({
            title: "Sotuvdagi Yo'qotilgan Imkoniyat (Missed Revenue)",
            desc: `Bo'lim tizimlashtirilmagani va jismoniy charchoq hisobiga sotuv konversiyasida taxminan ${Math.abs(salesInfo.convModifier)}% tushish mavjud. Bu oyiga o'rtacha ${fms.format(lostRevenue)} miqdorida daromadni yo'qotishingiz demakdir.`,
            type: "warning-step"
        });
    }

    // 4. Budget & CRM Penalty
    let baseBudget = reqLeads * cpl;
    let crmPenaltyBudget = 0;

    if (crmInfo.id !== 'yes') {
        crmPenaltyBudget = baseBudget * 0.20; // 20% budget penalty for lost leads
        recommendations.push({
            title: "Lidlar Kuyishi (CRM muammosi)",
            desc: "CRM tizimi yo'qligi va faqat bloknot/xotiraga tayanish sababli olib kelingan qimmat lidlarning taxminan 20% i uzil-kesil yo'qoladi. Bu to'g'ridan to'g'ri zarardir. Shoshilinch AmoCRM yoki Bitrix24 kabi tizim o'rnatish shart.",
            type: "warning-step"
        });
    }

    let totalBudget = baseBudget + crmPenaltyBudget;
    let cac = totalBudget / reqClients; // Customer Acquisition Cost
    let roas = (revGoal / totalBudget).toFixed(1);

    // 5. Traffic (Assuming ~4% Click-to-Lead/LP conversion)
    const traffic = Math.ceil(reqLeads / 0.04);

    recommendations.push({
        title: "Test Byudjeti Ajratish",
        desc: "Barcha xaridlar va ishga tushirishdan oldin hisoblangan byudjetning kamida 15-20% miqdorini sinov kampaniyalariga (CPL ni aniq o'lchashga) sarflashingiz tavsiya etiladi.",
        type: "normal-step"
    });

    // --- POPULATE DOM ---
    document.getElementById('res-clients').textContent = fmn.format(reqClients);
    document.getElementById('res-leads').textContent = fmn.format(reqLeads);
    document.getElementById('res-cpl').textContent = fms.format(cpl);
    document.getElementById('res-cac').textContent = fms.format(cac);

    document.getElementById('fin-base-budget').textContent = fms.format(baseBudget);

    const crmRow = document.getElementById('fin-crm-penalty-row');
    if (crmPenaltyBudget > 0) {
        crmRow.classList.remove('hidden');
        document.getElementById('fin-crm-penalty').textContent = "+" + fms.format(crmPenaltyBudget);
    } else {
        crmRow.classList.add('hidden');
    }

    const salesRow = document.getElementById('fin-sales-penalty-row');
    if (lostRevenue > 0) {
        salesRow.classList.remove('hidden');
        document.getElementById('fin-sales-penalty').textContent = "-" + fms.format(lostRevenue);
    } else {
        salesRow.classList.add('hidden');
    }

    document.getElementById('fin-total-budget').textContent = fms.format(totalBudget);
    document.getElementById('fin-roas').textContent = roas + "x";

    // Funnel DOM
    document.getElementById('funnel-traffic').textContent = fmn.format(traffic);
    document.getElementById('funnel-leads').textContent = fmn.format(reqLeads);
    document.getElementById('funnel-customers').textContent = fmn.format(reqClients);

    // Roadmap / Recommendations
    const auditContainer = document.getElementById('detailed-audit');
    auditContainer.innerHTML = '';

    recommendations.forEach((r, index) => {
        const d = document.createElement('div');
        d.className = `roadmap-step ${r.type}`;
        d.innerHTML = `
            <div class="roadmap-title">${index + 1}. ${r.title}</div>
            <div class="roadmap-desc">${r.desc}</div>
        `;
        auditContainer.appendChild(d);
    });
}

// Start
document.addEventListener('DOMContentLoaded', init);
