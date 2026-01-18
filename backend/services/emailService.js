const nodemailer = require('nodemailer');
const pool = require('../config/database');

// Create email transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Verify email configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('Email service configuration error:', error);
  } else {
    console.log('Email service is ready to send messages');
  }
});

// Send email notification
const sendEmail = async (to, subject, html, text) => {
  try {
    const mailOptions = {
      from: `"Executive Management System" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
      to: Array.isArray(to) ? to.join(', ') : to,
      subject,
      text: text || html.replace(/<[^>]*>/g, ''),
      html
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

// Send leave application notification
const sendLeaveApplicationEmail = async (leaveApplication, applicant, approvers) => {
  try {
    const leaveTypeNames = {
      'ANNUAL': 'Annual Leave',
      'SICK': 'Sick Leave',
      'PERSONAL': 'Personal Leave',
      'EMERGENCY': 'Emergency Leave',
      'UNPAID': 'Unpaid Leave'
    };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Leave Application Notification</h2>
        <p><strong>Applicant:</strong> ${applicant.first_name} ${applicant.last_name}</p>
        <p><strong>Leave Type:</strong> ${leaveTypeNames[leaveApplication.leave_type]}</p>
        <p><strong>Start Date:</strong> ${new Date(leaveApplication.start_date).toLocaleDateString()}</p>
        <p><strong>End Date:</strong> ${new Date(leaveApplication.end_date).toLocaleDateString()}</p>
        <p><strong>Days:</strong> ${leaveApplication.days}</p>
        <p><strong>Reason:</strong> ${leaveApplication.reason || 'N/A'}</p>
        <p style="margin-top: 20px;">
          <a href="${process.env.FRONTEND_URL}/leave/${leaveApplication.id}" 
             style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
            Review Application
          </a>
        </p>
      </div>
    `;

    const emails = approvers.map(approver => approver.email).filter(Boolean);
    
    if (emails.length > 0) {
      await sendEmail(
        emails,
        `Leave Application from ${applicant.first_name} ${applicant.last_name}`,
        html
      );
    }
  } catch (error) {
    console.error('Error sending leave application email:', error);
  }
};

// Send task assignment notification
const sendTaskAssignmentEmail = async (task, assignee) => {
  try {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">New Task Assignment</h2>
        <p><strong>Task:</strong> ${task.title}</p>
        <p><strong>Priority:</strong> ${task.priority}</p>
        ${task.due_date ? `<p><strong>Due Date:</strong> ${new Date(task.due_date).toLocaleDateString()}</p>` : ''}
        <p><strong>Description:</strong> ${task.description || 'N/A'}</p>
        <p style="margin-top: 20px;">
          <a href="${process.env.FRONTEND_URL}/tasks/${task.id}" 
             style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
            View Task
          </a>
        </p>
      </div>
    `;

    await sendEmail(
      assignee.email,
      `New Task Assigned: ${task.title}`,
      html
    );
  } catch (error) {
    console.error('Error sending task assignment email:', error);
  }
};

// Send deadline reminder
const sendDeadlineReminderEmail = async (item, user, itemType = 'Task') => {
  try {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #ff6b6b;">Deadline Reminder</h2>
        <p>This is a reminder that the following ${itemType.toLowerCase()} is approaching its deadline:</p>
        <p><strong>${itemType}:</strong> ${item.title || item.name}</p>
        <p><strong>Due Date:</strong> ${new Date(item.due_date).toLocaleDateString()}</p>
        ${item.description ? `<p><strong>Description:</strong> ${item.description}</p>` : ''}
        <p style="margin-top: 20px;">
          <a href="${process.env.FRONTEND_URL}/${itemType.toLowerCase()}s/${item.id}" 
             style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
            View ${itemType}
          </a>
        </p>
      </div>
    `;

    await sendEmail(
      user.email,
      `Deadline Reminder: ${item.title || item.name}`,
      html
    );
  } catch (error) {
    console.error('Error sending deadline reminder email:', error);
  }
};

module.exports = {
  sendEmail,
  sendLeaveApplicationEmail,
  sendTaskAssignmentEmail,
  sendDeadlineReminderEmail
};

