require('dotenv').config();
const express = require('express');
const twilio = require('twilio');

const app = express();
const PORT = process.env.PORT || 3000;

const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
const BUSINESS_WHATSAPP = process.env.BUSINESS_WHATSAPP_NUMBER;
const TWILIO_WHATSAPP_FROM = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';

app.use(express.json());

app.post('/api/webhook/calendly', async (req, res) => {
  console.log('📩 Webhook received');
  
  const { event, payload } = req.body;
  if (event !== 'invitee.created') return res.status(200).json({ message: 'ignored' });
  
  try {
    const invitee = payload?.invitee || {};
    const eventData = payload?.event || {};
    
    const customerName = invitee.name || 'Valued Customer';
    const customerEmail = invitee.email || '';
    
    let customerPhone = null;
    const questions = invitee.questions_and_answers || [];
    const phoneField = questions.find(q => 
      q.question?.toLowerCase().includes('phone') || 
      q.question?.toLowerCase().includes('whatsapp')
    );
    if (phoneField?.answer) customerPhone = phoneField.answer;
    
    let serviceBooked = eventData.name || 'Travel Service';
    const serviceField = questions.find(q => 
      q.question?.toLowerCase().includes('service') || 
      q.question?.toLowerCase().includes('package')
    );
    if (serviceField?.answer) serviceBooked = serviceField.answer;
    
    const bookingTime = eventData.start_time ? new Date(eventData.start_time).toLocaleString() : 'Scheduled';
    
    const customerMessage = `✅ Hello ${customerName}, your booking is confirmed!\n\nService: ${serviceBooked}\nTime: ${bookingTime}\n\nWe'll contact you shortly via WhatsApp. Thank you for choosing TravelFlow! ✈️`;
    
    const ownerMessage = `🚨 NEW BOOKING 🚨\n\nName: ${customerName}\nPhone: ${customerPhone || 'Not provided'}\nEmail: ${customerEmail}\nService: ${serviceBooked}\nTime: ${bookingTime}\n\nContact customer immediately!`;
    
    if (customerPhone) {
      await client.messages.create({
        body: customerMessage,
        from: TWILIO_WHATSAPP_FROM,
        to: `whatsapp:${customerPhone}`
      });
    }
    
    await client.messages.create({
      body: ownerMessage,
      from: TWILIO_WHATSAPP_FROM,
      to: BUSINESS_WHATSAPP
    });
    
    console.log(`✅ Booking processed: ${customerName}`);
    res.status(200).json({ success: true });
    
  } catch (error) {
    console.error('Error:', error.message);
    res.status(200).json({ success: false });
  }
});

app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));