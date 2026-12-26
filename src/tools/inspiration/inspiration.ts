import { questions } from './questions';
import { bindCopy } from '../../utils/clipboard';
import { requiredElement } from '../../utils/dom';

const display = requiredElement('question-display');
const copy = requiredElement('copy-btn');
if (!(copy instanceof HTMLButtonElement)) throw new Error('缺少复制按钮');
const setCopyText = bindCopy(copy);

requiredElement('draw-btn').addEventListener('click', () => {
    const question = questions[Math.floor(Math.random() * questions.length)];
    display.classList.remove('fade-in');
    void display.offsetWidth;
    display.textContent = question;
    display.classList.add('fade-in');
    setCopyText(question);
    copy.hidden = false;
});
