// ═══════════════════════════════════════════
// MediAssist - AI Chatbot (Rule-Based)
// ═══════════════════════════════════════════

class MediChatbot {
  constructor() {
    this.state = 'greeting';
    this.collectedData = {
      symptoms: '',
      duration: '',
      fever: '',
      age_group: '',
      chronic: []
    };
    this.messagesContainer = null;
    this.inputField = null;
  }

  init() {
    const toggle = document.getElementById('chatbot-toggle');
    const widget = document.getElementById('chatbot-widget');
    this.messagesContainer = document.getElementById('chatbot-messages');
    this.inputField = document.getElementById('chatbot-input');
    const sendBtn = document.getElementById('chatbot-send');

    if (!toggle || !widget) return;

    toggle.addEventListener('click', () => {
      widget.classList.toggle('show');
      if (widget.classList.contains('show') && this.messagesContainer.children.length === 0) {
        this.start();
      }
    });

    sendBtn.addEventListener('click', () => this.handleUserInput());
    this.inputField.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.handleUserInput();
    });
  }

  start() {
    this.addBotMessage("Hello! 👋 I'm MediBot, your medical assistant. I'll help you find the right medicine by asking a few quick questions.");
    setTimeout(() => {
      this.addBotMessage("What symptoms are you experiencing today? Please describe them briefly.");
      this.state = 'ask_symptoms';
    }, 800);
  }

  handleUserInput() {
    const input = this.inputField.value.trim();
    if (!input) return;

    this.addUserMessage(input);
    this.inputField.value = '';

    setTimeout(() => this.processInput(input), 500);
  }

  handleOptionClick(value, display) {
    this.addUserMessage(display || value);
    setTimeout(() => this.processInput(value), 500);
  }

  processInput(input) {
    switch (this.state) {
      case 'ask_symptoms':
        this.collectedData.symptoms = input;
        this.addBotMessage("Got it. How long have you been experiencing these symptoms?");
        this.addOptions([
          { value: '1-2 days', label: '1-2 days' },
          { value: '3-5 days', label: '3-5 days' },
          { value: '1 week+', label: '1 week+' },
          { value: '1 month+', label: '1 month+' }
        ]);
        this.state = 'ask_duration';
        break;

      case 'ask_duration':
        this.collectedData.duration = input;
        this.addBotMessage("Do you have a fever?");
        this.addOptions([
          { value: 'none', label: 'No Fever' },
          { value: 'low', label: 'Low Grade (<100°F)' },
          { value: 'high', label: 'High Grade (>100°F)' },
          { value: 'very_high', label: 'Very High' }
        ]);
        this.state = 'ask_fever';
        break;

      case 'ask_fever':
        this.collectedData.fever = input;

        // Follow-up based on fever
        if (input === 'high' || input === 'very_high') {
          this.addBotMessage("⚠️ High fever detected. Is the fever persistent (lasting more than 3 days)?");
          this.addOptions([
            { value: 'yes', label: 'Yes, persistent' },
            { value: 'no', label: 'No, intermittent' }
          ]);
          this.state = 'ask_fever_followup';
        } else {
          this.askAgeGroup();
        }
        break;

      case 'ask_fever_followup':
        if (input === 'yes') {
          this.collectedData.symptoms += ', persistent fever';
        }
        this.askAgeGroup();
        break;

      case 'ask_age':
        this.collectedData.age_group = input;
        this.addBotMessage("Do you have any of these chronic conditions?");
        this.addOptions([
          { value: 'none', label: 'None' },
          { value: 'diabetes', label: 'Diabetes' },
          { value: 'hypertension', label: 'Hypertension' },
          { value: 'asthma', label: 'Asthma' }
        ]);
        this.state = 'ask_chronic';
        break;

      case 'ask_chronic':
        if (input !== 'none') {
          this.collectedData.chronic.push(input);
        }
        this.showSummary();
        break;

      case 'done':
        this.addBotMessage("I've already submitted your symptoms. You can see the results above! If you need to check different symptoms, refresh the page. 😊");
        break;

      default:
        this.addBotMessage("I'm not sure what you mean. Could you please try again?");
    }
  }

  askAgeGroup() {
    this.addBotMessage("What is your age group?");
    this.addOptions([
      { value: 'child', label: 'Child (<12)' },
      { value: 'adult', label: 'Adult (12-60)' },
      { value: 'senior', label: 'Senior (>60)' }
    ]);
    this.state = 'ask_age';
  }

  showSummary() {
    const summary = `
      Great! Here's what I've gathered:
      
      🔹 **Symptoms:** ${this.collectedData.symptoms}
      🔹 **Duration:** ${this.collectedData.duration}
      🔹 **Fever:** ${this.collectedData.fever || 'None'}
      🔹 **Age Group:** ${this.collectedData.age_group}
      ${this.collectedData.chronic.length > 0 ? `🔹 **Chronic Conditions:** ${this.collectedData.chronic.join(', ')}` : ''}
    `;

    this.addBotMessage(summary);

    setTimeout(() => {
      this.addBotMessage("Would you like me to search for medicines based on these symptoms?");
      this.addOptions([
        { value: 'submit', label: '✅ Yes, find medicines!' },
        { value: 'restart', label: '🔄 Start over' }
      ]);
      this.state = 'confirm';
    }, 800);

    // Override state temporarily
    const originalState = this.state;
    this.state = 'confirm';
  }

  async submitSymptoms() {
    this.addBotMessage("🔍 Analyzing your symptoms...");

    try {
      // Fill the symptom form on the dashboard
      const symptomsField = document.getElementById('symptom-input');
      const durationField = document.getElementById('symptom-duration');
      const feverField = document.getElementById('symptom-fever');
      const ageField = document.getElementById('symptom-age');

      if (symptomsField) symptomsField.value = this.collectedData.symptoms;
      if (durationField) durationField.value = this.collectedData.duration;
      if (feverField) feverField.value = this.collectedData.fever;
      if (ageField) ageField.value = this.collectedData.age_group;

      // Trigger the form submission
      const form = document.getElementById('symptom-form');
      if (form) {
        form.dispatchEvent(new Event('submit', { cancelable: true }));
        this.addBotMessage("✅ Done! I've filled in your details and started the search. Check the results panel above!");
      } else {
        this.addBotMessage("Please use the Symptom Checker form above to submit your symptoms.");
      }

      this.state = 'done';
    } catch (error) {
      this.addBotMessage("❌ Sorry, something went wrong. Please try using the form directly.");
    }
  }

  addBotMessage(text) {
    const msg = document.createElement('div');
    msg.className = 'chat-message bot';
    msg.innerHTML = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
    this.messagesContainer.appendChild(msg);
    this.scrollToBottom();
  }

  addUserMessage(text) {
    const msg = document.createElement('div');
    msg.className = 'chat-message user';
    msg.textContent = text;
    this.messagesContainer.appendChild(msg);
    this.scrollToBottom();
  }

  addOptions(options) {
    const optionsDiv = document.createElement('div');
    optionsDiv.className = 'chat-options';

    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'chat-option-btn';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        // Remove all option buttons after click
        optionsDiv.remove();

        if (opt.value === 'submit') {
          this.addUserMessage(opt.label);
          this.submitSymptoms();
        } else if (opt.value === 'restart') {
          this.addUserMessage(opt.label);
          this.collectedData = { symptoms: '', duration: '', fever: '', age_group: '', chronic: [] };
          this.state = 'greeting';
          setTimeout(() => this.start(), 500);
        } else {
          this.handleOptionClick(opt.value, opt.label);
        }
      });
      optionsDiv.appendChild(btn);
    });

    this.messagesContainer.appendChild(optionsDiv);
    this.scrollToBottom();
  }

  scrollToBottom() {
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }
}
