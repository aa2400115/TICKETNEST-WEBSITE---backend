const getPreferences = (req, res) => {
    return res.status(200).json({
        data: {
            category: req.cookies.prefCategory || ''
        }
    });
};

const savePreferences = (req, res) => {
    const { category } = req.body;

    res.cookie('prefCategory', category || '', {
        maxAge: 30 * 24 * 60 * 60 * 1000,
        httpOnly: true,
        secure: false,
        sameSite: 'lax'
    });

    return res.status(200).json({
        message: 'Preference saved'
    });
};

module.exports = {
    getPreferences,
    savePreferences
};
