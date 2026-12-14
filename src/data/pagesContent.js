// Text for company and policy pages.
// Policy texts are general templates: have them reviewed by a legal adviser before publishing.

export const INFO_PAGES = {
  'about-us': {
    title: 'About Us',
    subtitle: 'Helping students learn, grow and achieve better grades since 2014.',
    sections: [
      {
        h: 'Who we are',
        p: [
          'Assignment Help is an academic support service for university and college students. Our team of 4,500+ subject experts helps students understand difficult topics, plan their work and meet tight deadlines.',
          'Our writers hold Master’s and PhD degrees from leading universities and are matched to each order by subject and academic level.',
        ],
      },
      {
        h: 'What we believe',
        p: ['Every student deserves clear, honest support. We write every piece from scratch, keep your details private, and stay in touch until you are completely happy with the result.'],
      },
    ],
    blocks: ['stats', 'guarantees'],
  },
  'why-choose-us': {
    title: 'Why Choose Us',
    subtitle: 'What makes students across India trust Assignment Help.',
    sections: [
      {
        h: 'Reasons students choose us',
        list: [
          'Ph.D. and Master’s qualified writers matched to your subject',
          'Original, AI-free work with a free plagiarism report',
          'Deadlines from 12 hours, with progress updates',
          'Free revisions and a money-back guarantee',
          'Support by phone, email and WhatsApp, 24/7',
          'Student-friendly prices with up to 51% off',
        ],
      },
    ],
    blocks: ['why', 'guarantees', 'stats'],
  },
  guarantee: {
    title: 'Our Guarantees',
    subtitle: 'Clear promises on quality, deadlines, privacy and refunds.',
    sections: [
      { h: 'Quality guarantee', p: ['Your work follows your brief, marking criteria and referencing style. If it does not, we revise it for free.'] },
      { h: 'On-time delivery', p: ['We plan every order around your deadline. If we are late, you are entitled to a partial or full refund under our refund policy.'] },
      { h: 'Plagiarism-free work', p: ['Every order is written from scratch and checked with plagiarism software. You receive the similarity report free of charge.'] },
      { h: 'Privacy and confidentiality', p: ['We never share your personal details or files. Payments are processed securely by trusted payment providers.'] },
      { h: 'Money-back guarantee', p: ['If we cannot deliver what was agreed, you can request a refund. See the refund policy for details.'] },
    ],
    blocks: ['guarantees'],
  },
  'how-it-works': {
    title: 'How It Works',
    subtitle: 'Place your order in three simple steps and track it until delivery.',
    sections: [
      {
        h: 'From order to delivery',
        list: [
          'Fill in the order form with your subject, deadline and instructions',
          'Upload your files and get an instant price',
          'Pay securely; a matched expert starts straight away',
          'Message your writer from your dashboard at any time',
          'Download the finished work and request free revisions',
        ],
      },
    ],
    blocks: ['how', 'faq'],
  },
  'vision-and-mission': {
    title: 'Vision and Mission',
    subtitle: 'Why we exist and where we are going.',
    sections: [
      { h: 'Our vision', p: ['A world where every student can get expert academic guidance, whenever they need it and whatever their budget.'] },
      { h: 'Our mission', p: ['To give students reliable, honest and affordable support from qualified experts, helping them learn their subject and reach their goals.'] },
      { h: 'Our values', list: ['Integrity: original work and honest advice', 'Quality: experts matched to every subject', 'Care: support that listens', 'Privacy: your details stay yours'] },
    ],
    blocks: ['stats'],
  },
  faq: {
    title: 'Frequently Asked Questions',
    subtitle: 'Everything you need to know before placing your order.',
    sections: [],
    blocks: ['faq'],
  },
  'download-app': {
    title: 'Download Our App',
    subtitle: 'Order, track and chat with your writer from your phone.',
    sections: [
      {
        h: 'Everything in your pocket',
        list: ['Place orders and get instant quotes', 'Live order tracking and notifications', 'Chat with your writer', 'Exclusive app-only discounts'],
      },
    ],
    blocks: ['app'],
  },
};

export const POLICIES = {
  'refund-policy': {
    title: 'Refund Policy',
    sections: [
      { h: 'When you can request a refund', list: ['The work was delivered after the agreed deadline', 'The work does not follow your original instructions and revisions did not fix it', 'You paid twice for the same order', 'You cancel before a writer has started'] },
      { h: 'How to request a refund', p: ['Contact support from your dashboard or by email with your order number and the reason for the request. We reply within 48 hours.'] },
      { h: 'How refunds are paid', p: ['Approved refunds are returned to your original payment method or your wallet, usually within 5–10 working days.'] },
    ],
  },
  'cancellation-policy': {
    title: 'Cancellation Policy',
    sections: [
      { h: 'Cancelling an order', p: ['You can cancel an order at any time before it is delivered. The amount refunded depends on how much work has already been completed.'] },
      { h: 'Refund amounts', list: ['Before a writer is assigned: full refund', 'Writer assigned, work not started: 90% refund', 'Work in progress: partial refund based on progress', 'After delivery: see the refund policy'] },
    ],
  },
  'terms-conditions': {
    title: 'Terms & Conditions',
    sections: [
      { h: 'About these terms', p: ['By using this website and placing an order, you agree to these terms. Please read them carefully.'] },
      { h: 'Use of our work', p: ['Work we provide is for research and reference purposes. You are responsible for using it in line with your institution’s academic integrity rules.'] },
      { h: 'Orders and payments', p: ['Prices are shown before you pay. An order starts once payment is confirmed. Deadlines run from the time of payment.'] },
      { h: 'Accounts', p: ['Keep your login details safe. You are responsible for activity on your account.'] },
      { h: 'Changes to these terms', p: ['We may update these terms. The latest version is always available on this page.'] },
    ],
  },
  'privacy-policy': {
    title: 'Privacy Policy',
    sections: [
      { h: 'What we collect', list: ['Contact details you give us (name, email, phone)', 'Order details and files you upload', 'Payment confirmation (we never store full card numbers)', 'Basic usage data to keep the site secure and improve it'] },
      { h: 'How we use it', p: ['To process orders, contact you about them, provide support and, if you agree, send offers. We never sell your data.'] },
      { h: 'Your rights', p: ['You can ask to see, correct or delete your data at any time by contacting us.'] },
      { h: 'Cookies', p: ['We use essential cookies to keep you logged in, and optional analytics cookies only with your consent.'] },
    ],
  },
  'fair-usage-policy': {
    title: 'Fair Usage Policy',
    sections: [
      { h: 'Using our work fairly', p: ['Our work is a model answer and study aid. Use it to understand the topic, as a reference, or as a guide to structure and argument.'] },
      { h: 'What is not allowed', list: ['Submitting our work as your own where your institution forbids it', 'Reselling or publishing our work', 'Sharing account access with others'] },
    ],
  },
  'ios-term-condition': {
    title: 'iOS App Terms & Conditions',
    sections: [
      { h: 'Using the iOS app', p: ['These terms apply to the Assignment Help app for iPhone and iPad, in addition to our website terms and conditions.'] },
      { h: 'In-app orders', p: ['Orders placed in the app follow the same pricing, refund and cancellation policies as the website.'] },
    ],
  },
  'ios-privacy-policy': {
    title: 'iOS App Privacy Policy',
    sections: [
      { h: 'Data in the app', p: ['The app collects the same information as the website, plus notification tokens if you allow push notifications.'] },
      { h: 'Permissions', p: ['The app only asks for access to files and photos when you choose to upload them to an order.'] },
    ],
  },
};
