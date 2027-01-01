/* Logic for practice.html. Data: bee-data.js. Progress stays in this browser (localStorage). */
(() => {
    const $ = (id) => document.getElementById(id);
    const PAPERS = {
        1: 'Paper 1: Energy Management & Audit',
        2: 'Paper 2: Thermal Utilities',
        3: 'Paper 3: Electrical Utilities',
    };
    const KEY = 'iaemp-bee-progress';
    const idOf = (q) => `${q.p}.${q.n}`;

    // { "1.7": true (last answer right) | false (wrong) }
    let progress = {};
    try { progress = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* storage blocked */ }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch (e) { /* storage blocked */ } };

    let paper = 1, mode = 'learn', session = null, timer = null;

    const el = (tag, cls, text) => {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    };
    const show = (view) => ['bee-setup', 'bee-quiz', 'bee-result'].forEach((v) => { $(v).hidden = v !== view; });
    const toTop = () => window.scrollTo({ top: document.querySelector('.bee').offsetTop - 90, behavior: 'instant' });
    const shuffle = (list) => {
        for (let i = list.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [list[i], list[j]] = [list[j], list[i]];
        }
        return list;
    };
    const inPaper = () => BEE_QUESTIONS.filter((q) => paper === 0 || q.p === paper);

    function renderSetup() {
        document.querySelectorAll('[data-paper]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.paper === paper)));
        document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));

        const topic = $('bee-topic');
        const previous = topic.value;
        const counts = {};
        inPaper().forEach((q) => { counts[q.t] = (counts[q.t] || 0) + 1; });
        topic.replaceChildren(new Option(`All topics (${inPaper().length})`, ''),
            ...Object.entries(counts).map(([t, c]) => new Option(`${t} (${c})`, t)));
        topic.value = previous in counts ? previous : '';

        const wrong = inPaper().filter((q) => progress[idOf(q)] === false).length;
        $('bee-mistakes').textContent = `Practise my mistakes (${wrong})`;
        $('bee-mistakes').disabled = wrong === 0;

        $('bee-progress').replaceChildren(...Object.entries(PAPERS).map(([p, name]) => {
            const qs = BEE_QUESTIONS.filter((q) => q.p === +p);
            const right = qs.filter((q) => progress[idOf(q)] === true).length;
            const tried = qs.filter((q) => idOf(q) in progress).length;
            const row = el('div', 'bee-progress-row');
            const bar = el('div', 'bee-bar');
            const fill = el('i');
            fill.style.width = `${(right / qs.length) * 100}%`;
            bar.append(fill);
            row.append(el('span', '', name), el('small', '', `${right} of ${qs.length} correct, ${tried} tried`), bar);
            return row;
        }));
    }

    function start(list) {
        if (!list.length) return;
        session = { list, at: 0, picked: list.map(() => null), exam: mode === 'exam', done: false };
        clearInterval(timer);
        $('bee-timer').textContent = '';
        if (session.exam) {
            // Section I is 1 mark a question; allow a little over a minute for each.
            const end = Date.now() + list.length * 72000;
            const tick = () => {
                const left = Math.max(0, Math.round((end - Date.now()) / 1000));
                $('bee-timer').textContent = `Time left ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
                if (left === 0) finish();
            };
            tick();
            timer = setInterval(tick, 1000);
        }
        show('bee-quiz');
        renderQuestion();
        toTop();
    }

    function startFromSetup() {
        const topic = $('bee-topic').value;
        const count = +$('bee-count').value;
        let list = inPaper().filter((q) => !topic || q.t === topic);
        if ($('bee-order').value === 'random') shuffle(list);
        if (count) list = list.slice(0, count);
        start(list);
    }

    function explanation(q) {
        const box = el('div', 'bee-explain');
        box.append(
            el('h3', '', `Answer: ${'ABCD'[q.a]}. ${q.o[q.a]}`),
            el('p', '', q.why),
            el('p', 'tip', `Exam tip: ${q.tip}`),
            el('p', 'src', `BEE 25th NCE, September 2025, ${PAPERS[q.p]}, Q${q.n}. Explanation written for IAEMP practice.`));
        return box;
    }

    function renderQuestion() {
        const { list, at, picked, exam, done } = session;
        const q = list[at];
        const revealed = !exam && picked[at] !== null;
        const right = list.filter((x, i) => picked[i] === x.a).length;
        const answered = picked.filter((p) => p !== null).length;

        $('bee-count-label').textContent = `Question ${at + 1} of ${list.length}`;
        $('bee-score-label').textContent = exam ? `${answered} answered` : `Score ${right} of ${answered}`;
        $('bee-tag').textContent = `Paper ${q.p} · ${q.t}`;
        $('bee-question').textContent = q.q;

        $('bee-options').replaceChildren(...q.o.map((text, i) => {
            const button = el('button', 'bee-option');
            button.type = 'button';
            button.append(el('b', '', 'ABCD'[i]), el('span', '', text));
            if (revealed) {
                button.disabled = true;
                if (i === q.a) button.classList.add('right');
                else if (i === picked[at]) button.classList.add('wrong');
            } else if (picked[at] === i) {
                button.classList.add('selected');
            }
            button.addEventListener('click', () => choose(i));
            return button;
        }));

        $('bee-feedback').replaceChildren(...(revealed ? [explanation(q)] : []));
        $('bee-prev').disabled = at === 0;
        $('bee-next').textContent = at === list.length - 1 ? 'See result' : 'Next';
        $('bee-finish').textContent = exam && !done ? 'Submit test' : 'Finish now';

        $('bee-palette').replaceChildren(...list.map((x, i) => {
            const button = el('button', '', String(i + 1));
            button.type = 'button';
            button.setAttribute('aria-label', `Question ${i + 1}`);
            if (picked[i] !== null) button.classList.add(exam ? 'done' : picked[i] === x.a ? 'right' : 'wrong');
            if (i === at) button.classList.add('current');
            button.addEventListener('click', () => go(i));
            return button;
        }));
    }

    function choose(i) {
        const { list, at, picked, exam } = session;
        if (!exam && picked[at] !== null) return;
        picked[at] = i;
        if (!exam) {
            progress[idOf(list[at])] = i === list[at].a;
            save();
        }
        renderQuestion();
    }

    function go(i) {
        session.at = i;
        renderQuestion();
        toTop();
    }

    function finish() {
        clearInterval(timer);
        const { list, picked, exam } = session;
        session.done = true;
        if (exam) {
            list.forEach((q, i) => { if (picked[i] !== null) progress[idOf(q)] = picked[i] === q.a; });
            save();
        }
        const right = list.filter((q, i) => picked[i] === q.a).length;
        $('bee-result-score').textContent = `${right} / ${list.length}`;
        $('bee-result-text').textContent =
            `${Math.round((right / list.length) * 100)}% correct. ${picked.filter((p) => p === null).length} not answered.`;

        const topics = {};
        list.forEach((q, i) => {
            const t = topics[q.t] || (topics[q.t] = [0, 0]);
            t[0] += picked[i] === q.a ? 1 : 0;
            t[1] += 1;
        });
        $('bee-result-topics').replaceChildren(...Object.entries(topics).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([name, [ok, all]]) => {
            const row = el('div', 'bee-progress-row');
            const bar = el('div', 'bee-bar');
            const fill = el('i');
            fill.style.width = `${(ok / all) * 100}%`;
            bar.append(fill);
            row.append(el('span', '', name), el('small', '', `${ok} of ${all}`), bar);
            return row;
        }));

        $('bee-review').replaceChildren(...list.map((q, i) => {
            const item = el('details');
            const mark = picked[i] === null ? '○' : picked[i] === q.a ? '✅' : '❌';
            item.append(el('summary', '', `${mark} ${i + 1}. ${q.q}`));
            if (picked[i] !== null && picked[i] !== q.a) {
                item.append(el('p', 'bee-note', `You chose ${'ABCD'[picked[i]]}. ${q.o[picked[i]]}`));
            }
            item.append(explanation(q));
            return item;
        }));
        show('bee-result');
        toTop();
    }

    function home() {
        clearInterval(timer);
        session = null;
        renderSetup();
        show('bee-setup');
        toTop();
    }

    document.querySelectorAll('[data-paper]').forEach((b) => b.addEventListener('click', () => { paper = +b.dataset.paper; renderSetup(); }));
    document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; renderSetup(); }));
    $('bee-start').addEventListener('click', startFromSetup);
    $('bee-mistakes').addEventListener('click', () => { mode = 'learn'; start(shuffle(inPaper().filter((q) => progress[idOf(q)] === false))); });
    $('bee-reset').addEventListener('click', () => {
        if (confirm('Clear your saved practice progress on this device?')) { progress = {}; save(); renderSetup(); }
    });
    $('bee-prev').addEventListener('click', () => go(session.at - 1));
    $('bee-next').addEventListener('click', () => (session.at === session.list.length - 1 ? finish() : go(session.at + 1)));
    $('bee-finish').addEventListener('click', () => {
        const blank = session.picked.filter((p) => p === null).length;
        if (!session.exam || !blank || confirm(`${blank} question(s) not answered. Submit anyway?`)) finish();
    });
    $('bee-quit').addEventListener('click', home);
    $('bee-again').addEventListener('click', home);

    // Keyboard: A-D or 1-4 choose, arrows move.
    document.addEventListener('keydown', (e) => {
        if (!session || $('bee-quiz').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
        const i = 'abcd1234'.indexOf(e.key.toLowerCase());
        if (e.key.length === 1 && i >= 0) choose(i % 4);
        else if (e.key === 'ArrowLeft' && session.at > 0) go(session.at - 1);
        else if (e.key === 'ArrowRight' && session.at < session.list.length - 1) go(session.at + 1);
    });

    renderSetup();
})();
