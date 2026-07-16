

// import express from 'express';
// import SessionRequest from '../models/session.js';
// import createCalendarEvent from '../utils/createCalenderEvent.js';
// import sendEmail from '../utils/sendEmail.js';

// import User from '../models/user.js';
// import Senior from '../models/senior.js';

// const router = express.Router();


// router.post('/confirm/:id', async (req, res) => {
//   const sessionId = req.params.id;
//   const { scheduledAt } = req.body;

//   try {
//     console.log(" Fetching session...");
//     const session = await SessionRequest.findById(sessionId)
//       .populate('student')
//       .populate({ path: 'senior', populate: { path: 'name' } });

//     if (!session) {
//       console.error("Session not found.");
//       return res.status(404).send("Session not found");
//     }

//     console.log("Session loaded:", session);

//     const startTime = new Date(scheduledAt);
//     const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);

//     const calendarEvent = await createCalendarEvent({
//       summary: 'Senior Connect Session',

//       description: ` Mentorship Session with ${session.senior.name.name} is scheduled.`,
//       startTime,
//       endTime,
//       attendeeEmails: [
//         session.student.email,
//         session.senior.name.email
//       ],
//     });

//     console.log(" Event created:", calendarEvent);

//     session.status = 'confirmed';
//     session.scheduledAt = scheduledAt;
//     session.googleMeetLink = calendarEvent.hangoutLink;
//     await session.save();
//     console.log(" Session updated in DB");

//     await sendEmail(
//       session.student.email,
//       " Your Mentorship Session is Confirmed. Kindly check the time and meet link.",
//       `<h2>Your session is confirmed</h2>
//        <p>Date: ${startTime.toLocaleString()}</p>
//        <p>Meet Link: <a href="${calendarEvent.hangoutLink}">${calendarEvent.hangoutLink}</a></p>`
//     );

//     console.log(" Email sent to student");

//     res.send({
//       message: "Session confirmed successfully",
//       meetLink: calendarEvent.hangoutLink,
//     });

//   } catch (error) {
//     console.error(" Full error:", error);
//     res.status(500).send(` Something went wrong: ${error.message}`);
//   }
// });

// export default router;


import express from 'express';
import SessionRequest from '../models/session.js';
// import createCalendarEvent from '../utils/createCalenderEvent.js';
import sendEmail from '../utils/sendEmail.js';
import authenticate from '../middleware/authmiddleware.js';

const router = express.Router();

router.post('/confirm/:id', authenticate, async (req, res) => {
  const sessionId = req.params.id;
  const { scheduledAt } = req.body;

  try {
    console.log(" Fetching session...", sessionId);
    const session = await SessionRequest.findById(sessionId)
      .populate('student')
      .populate({ path: 'senior', populate: { path: 'name' } });

    if (!session) {
      console.error(" Session not found.");
      return res.status(404).json({ message: "Session not found" });
    }
    if (
      session.senior.name._id.toString() !== req.user.id
    ) {
      return res.status(403).json({
        message: "You are not authorized to confirm this session."
      });
    }

    console.log(" Session loaded:", session);


    const startTime = new Date(scheduledAt);
    const endTime = new Date(startTime.getTime() + 60 * 60 * 1000);

    // const calendarEvent = await createCalendarEvent({
    //   summary: 'Senior Connect Session',
    //   description: `JEE: ${session.student?.jeePercentile}, CET: ${session.student?.cetPercentile}`,
    //   startTime,
    //   endTime,
    //   attendeeEmails: [
    //     session.student?.email,
    //     session.senior?.name?.email
    //   ],
    // });

    // console.log("Event created:", calendarEvent);

    const meetLink = "https://meet.google.com/urz-eufn-fyh?hs=224";

    session.status = 'confirmed';
    session.scheduledAt = scheduledAt;
    session.googleMeetLink = meetLink;
    await session.save();

    console.log("Session updated in DB");

    // await sendEmail(
    //   session.student.email,
    //   "Your Session is Confirmed",
    //   `<h2>Your session is confirmed</h2>
    //    <p>Date: ${startTime.toLocaleString('en-IN')}</p>
    //    <p>Meet Link: <a href="${meetLink}">${meetLink}</a></p>`
    // );

    await Promise.all([
      sendEmail(
        session.student.email,
        "Your Session is Confirmed",
        `
        <h2>Your mentorship session has been confirmed.</h2>
        <p><strong>Date:</strong> ${startTime.toLocaleString("en-IN")}</p>
        <p><strong>Google Meet:</strong>
          <a href="${meetLink}">${meetLink}</a>
        </p>
        `
      ),

      sendEmail(
        session.senior.name.email,
        "Mentorship Session Confirmed",
        `
        <h2>You have confirmed a mentorship session.</h2>
        <p><strong>Student:</strong> ${session.student.name}</p>
        <p><strong>Date:</strong> ${startTime.toLocaleString("en-IN")}</p>
        <p><strong>Google Meet:</strong>
          <a href="${meetLink}">${meetLink}</a>
        </p>
        `
      )
    ]);

    console.log(" Email sent to successfully");

    res.json(200)({
      message: "Session confirmed successfully",
      meetLink: meetLink
    });

  } catch (error) {
    console.error("Error in confirm route:", error);
    // res.status(500).json({ message: `Something went wrong: ${error.message}` });
    res.status(500).json({ message: `Something went wrong: ${error.message}` });

  }
});

export default router;


