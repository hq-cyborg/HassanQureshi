const readline = require('readline');
const fs = require('fs');
const path = require('path');
const db = require('./db'); // MongoDB functions
require('./events/logger');

const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// --- HTTP routes to view records ---
app.get('/records', async (req, res) => {
  try {
    const records = await db.listRecords();
    console.log(`📥 [HTTP GET] /records - ${records.length} records sent`);
    res.json(records);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/records/:id', async (req, res) => {
  try {
    const records = await db.listRecords();
    const record = records.find(r => r.id === req.params.id);
    console.log(`📥 [HTTP GET] /records/${req.params.id}`);
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json(record);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// --- Start HTTP server ---
app.listen(PORT, () => {
  console.log(`🚀 NodeVault HTTP server listening on port ${PORT}`);
});

// --- CLI Interface ---
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Backup folder
const backupDir = path.join(__dirname, 'backups');
if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);

// Backup using MongoDB
async function backupVault() {
  const records = await db.listRecords();
  const timestamp = new Date().toISOString().replace(/:/g, '-');
  const backupFile = path.join(backupDir, `backup_${timestamp}.json`);

  fs.writeFileSync(backupFile, JSON.stringify(records, null, 2));
  console.log(`💾 Backup created: ${backupFile}`);
}

// --- CLI Menu ---
async function menu() {
  console.log(`
===== NodeVault =====
1. Add Record
2. List Records
3. Update Record
4. Delete Record
6. Search Records
7. Sort Records
8. Export Data
9. View Vault Statistics
5. Exit
=====================
  `);

  rl.question('Choose option: ', async ans => {
    switch (ans.trim()) {
      case '1':
        rl.question('Enter name: ', name => {
          rl.question('Enter value: ', async value => {
            await db.addRecord({ name, value });
            console.log('✅ Record added successfully!');
            await backupVault();
            menu();
          });
        });
        break;

      case '2': {
        const records = await db.listRecords();
        if (records.length === 0) console.log('No records found.');
        else records.forEach(r =>
          console.log(`ID: ${r.id} | Name: ${r.name} | Value: ${r.value}`)
        );
        menu();
        break;
      }

      case '3':
        rl.question('Enter record ID to update: ', id => {
          rl.question('New name: ', name => {
            rl.question('New value: ', async value => {
              const updated = await db.updateRecord(id, name, value);
              console.log(updated ? '✅ Record updated!' : '❌ Record not found.');
              menu();
            });
          });
        });
        break;

      case '4':
        rl.question('Enter record ID to delete: ', async id => {
          const deleted = await db.deleteRecord(id);
          console.log(deleted ? '🗑️ Record deleted!' : '❌ Record not found.');
          if (deleted) await backupVault();
          menu();
        });
        break;

      case '6':
        rl.question('Enter search keyword (name or ID): ', async keyword => {
          const records = await db.listRecords();
          const results = records.filter(r =>
            r.name.toLowerCase().includes(keyword.toLowerCase()) ||
            r.id === keyword
          );

          if (results.length === 0) console.log('No records found.');
          else {
            console.log(`Found ${results.length} record(s):`);
            results.forEach(r =>
              console.log(`ID: ${r.id} | Name: ${r.name} | Value: ${r.value}`)
            );
          }
          menu();
        });
        break;

      case '7':
        rl.question('Sort by (name/date): ', field => {
          rl.question('Order (asc/desc): ', async order => {
            const records = await db.listRecords();
            let sorted = [...records];

            if (field.toLowerCase() === 'name') {
              sorted.sort((a, b) => a.name.localeCompare(b.name));
            } else if (field.toLowerCase() === 'date') {
              sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            }

            if (order.toLowerCase() === 'desc') sorted.reverse();

            sorted.forEach(r =>
              console.log(`ID: ${r.id} | Name: ${r.name} | Value: ${r.value}`)
            );

            menu();
          });
        });
        break;

      case '8': {
        const data = await db.listRecords();
        const exportFile = path.join(__dirname, 'export.txt');

        const header = `Exported at: ${new Date().toLocaleString()}\nTotal Records: ${data.length}\n\n`;
        const content = data
          .map(r => `ID: ${r.id} | Name: ${r.name} | Value: ${r.value}`)
          .join('\n');

        fs.writeFileSync(exportFile, header + content);
        console.log(`✅ Data exported to ${exportFile}`);
        menu();
        break;
      }

      case '9': {
        const allRecords = await db.listRecords();

        if (allRecords.length === 0) {
          console.log("No records found.");
          return menu();
        }

        const lastModified = new Date(Math.max(...allRecords.map(r => new Date(r.createdAt))));
        const longestName = allRecords.reduce((a, b) =>
          a.name.length > b.name.length ? a : b
        );
        const dates = allRecords.map(r => new Date(r.createdAt));
        const earliest = new Date(Math.min(...dates));
        const latest = new Date(Math.max(...dates));

        console.log(`
Vault Statistics:
-------------------------
Total Records: ${allRecords.length}
Last Modified: ${lastModified}
Longest Name: ${longestName.name} (${longestName.name.length} chars)
Earliest Record: ${earliest.toLocaleString()}
Latest Record: ${latest.toLocaleString()}
        `);

        menu();
        break;
      }

      case '5':
        console.log('👋 Exiting NodeVault...');
        rl.close();
        break;

      default:
        console.log('Invalid option.');
        menu();
    }
  });
}

menu();

