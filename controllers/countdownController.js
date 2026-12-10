const RELEASE_DATE = new Date('2026-12-16T00:00:00+02:00');

const getCountdown = (req, res) => {
    const now = new Date();
    let remaining = RELEASE_DATE.getTime() - now.getTime();

    if (remaining < 0) {
        remaining = 0;
    }

    const secondsLeft = Math.floor(remaining / 1000);
    const days = Math.floor(secondsLeft / 86400);
    const hours = Math.floor((secondsLeft % 86400) / 3600);
    const minutes = Math.floor((secondsLeft % 3600) / 60);
    const seconds = secondsLeft % 60;

    return res.status(200).json({
        data: {
            movie: 'Avengers: Doomsday',
            country: 'Egypt',
            releaseDate: '16 December 2026, 12:00 AM Cairo time',
            serverTime: now.toISOString(),
            secondsLeft: secondsLeft,
            days: days,
            hours: hours,
            minutes: minutes,
            seconds: seconds,
            released: secondsLeft === 0
        }
    });
};

module.exports = {
    getCountdown
};
