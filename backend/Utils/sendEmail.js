const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  try {
    const transporter = nodemailer.createTransporter({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: 'lokeshnagaraj082@gmail.com',
        pass: 'boxk mrse ginx hwag',   // ← your App Password with spaces
      },
    });

    await transporter.sendMail({
      from: '"EcomApp" <lokeshnagaraj082@gmail.com>',
      to: options.to,
      subject: options.subject,
      html: options.html,
    });

    console.log('REAL EMAIL SENT TO:', options.to);
  } catch (error) {
    console.log('Email failed:', error.message);
  }
};

module.exports = sendEmail;