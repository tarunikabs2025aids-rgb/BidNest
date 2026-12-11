const cron = require('node-cron');
const Requirement = require('../models/Requirement');
const { notifyUser, getSocketIO } = require('./notificationService');

async function processExpiredAuctions() {
  const now = new Date();
  const oneHourAhead = new Date(now.getTime() + 60 * 60 * 1000);

  // 1. Transition open auctions ending within 1 hour to closing_soon
  const closingSoonList = await Requirement.find({
    status: 'open',
    endsAt: { $gt: now, $lte: oneHourAhead },
  });

  for (const reqDoc of closingSoonList) {
    reqDoc.status = 'closing_soon';
    await reqDoc.save();
    await notifyUser({
      userId: reqDoc.customer,
      type: 'closing_soon',
      title: 'Auction Closing Soon',
      message: `Your requirement "${reqDoc.title}" is closing in under 1 hour (${reqDoc.bidCount} bids received).`,
      link: `/auctions/${reqDoc._id}`,
    });
  }

  // 2. Auto-close auctions whose deadline has passed
  const expiredList = await Requirement.find({
    status: { $in: ['open', 'closing_soon'] },
    endsAt: { $lte: now },
  });

  const io = getSocketIO();

  for (const reqDoc of expiredList) {
    const newStatus = reqDoc.bidCount > 0 ? 'closed' : 'expired';
    reqDoc.status = newStatus;
    await reqDoc.save();

    await notifyUser({
      userId: reqDoc.customer,
      type: 'auction_ended',
      title: newStatus === 'closed' ? 'Auction Closed — Review Quotations' : 'Auction Expired',
      message:
        newStatus === 'closed'
          ? `Bidding has ended on "${reqDoc.title}". Compare ${reqDoc.bidCount} quotes and award the best provider.`
          : `"${reqDoc.title}" ended with 0 bids. You can extend or repost it anytime.`,
      link: `/auctions/${reqDoc._id}`,
    });

    if (io) {
      io.to(`auction:${reqDoc._id}`).emit('auction:ended', {
        requirementId: reqDoc._id,
        status: newStatus,
        bidCount: reqDoc.bidCount,
        lowestBidAmount: reqDoc.lowestBidAmount,
      });
      io.emit('auction:updated', {
        requirementId: reqDoc._id,
        status: newStatus,
      });
    }
  }

  return {
    markedClosingSoon: closingSoonList.length,
    closedOrExpired: expiredList.length,
  };
}

let cronTask = null;

function startAuctionCron() {
  if (cronTask) return cronTask;
  cronTask = cron.schedule('*/30 * * * * *', async () => {
    try {
      await processExpiredAuctions();
    } catch (err) {
      console.error('[CRON] Auction scheduler error:', err.message);
    }
  });
  return cronTask;
}

function stopAuctionCron() {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
  }
}

module.exports = { processExpiredAuctions, startAuctionCron, stopAuctionCron };
