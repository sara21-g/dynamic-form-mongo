const connectToDatabase = require('./db');
const Contact = require('./models/Contact');

module.exports = async function handler(req, res) {
    // Set CORS headers just in case
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    try {
        await connectToDatabase();
        const { id, action } = req.query;

        switch (req.method) {
            case 'GET':
                // Fetch all contacts
                const contacts = await Contact.find({}).sort({ order: 1, createdAt: -1 });
                res.status(200).json(contacts);
                break;

            case 'POST':
                if (action === 'bulk_import') {
                    // Import multiple contacts
                    const imported = await Contact.insertMany(req.body);
                    res.status(201).json(imported);
                } else {
                    // Create single contact
                    const newContact = await Contact.create(req.body);
                    res.status(201).json(newContact);
                }
                break;

            case 'PUT':
                if (action === 'clear_all') {
                    // Handle clear all
                    await Contact.deleteMany({});
                    res.status(200).json({ message: 'All contacts deleted successfully' });
                } else if (action === 'reorder') {
                    // Reorder contacts (receives an array of IDs in the new order)
                    const { orderedIds } = req.body;
                    const bulkOps = orderedIds.map((_id, index) => ({
                        updateOne: {
                            filter: { _id },
                            update: { order: index }
                        }
                    }));
                    if (bulkOps.length > 0) {
                        await Contact.bulkWrite(bulkOps);
                    }
                    res.status(200).json({ message: 'Reordered successfully' });
                } else if (id) {
                    // Update single contact
                    const updatedContact = await Contact.findByIdAndUpdate(
                        id,
                        req.body,
                        { new: true, runValidators: true }
                    );
                    if (!updatedContact) {
                        return res.status(404).json({ message: 'Contact not found' });
                    }
                    res.status(200).json(updatedContact);
                } else {
                    res.status(400).json({ message: 'Missing ID or action for PUT request' });
                }
                break;

            case 'DELETE':
                if (action === 'clear_all') {
                    // Alternative for clear all
                    await Contact.deleteMany({});
                    res.status(200).json({ message: 'All contacts deleted successfully' });
                } else if (id) {
                    // Delete single contact
                    const deletedContact = await Contact.findByIdAndDelete(id);
                    if (!deletedContact) {
                        return res.status(404).json({ message: 'Contact not found' });
                    }
                    res.status(200).json({ message: 'Contact deleted successfully' });
                } else {
                    res.status(400).json({ message: 'Missing ID for DELETE request' });
                }
                break;

            default:
                res.status(405).json({ message: 'Method Not Allowed' });
                break;
        }
    } catch (error) {
        console.error('API Error:', error);
        res.status(500).json({ message: 'Internal Server Error', error: error.message });
    }
};
