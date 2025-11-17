const readline = require('readline');
const fs = require('fs');
const path = require('path');
const db = require('./db');
require('./events/logger'); // Initialize event logger

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Ensure backups folder exists
const backupDir = path.join(__dirname, 'backups');
if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);

function backupVault() {
  const timestamp = new Date().toISOString().replace(/:/g, '-');
  const backupFile = path.join(backupDir, `backup_${timestamp}.json`);
  fs.writeFileSync(backupFile, JSON.stringify(db.listRecords(), null, 2));
  console.log(`💾 Backup created: ${backupFile}`);
}

function menu() {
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

  rl.question('Choose option: ', ans => {
    switch (ans.trim()) {

      // Add Record
      case '1':
        rl.question('Enter name: ', name => {
          rl.question('Enter value: ', value => {
            db.addRecord({ name, value });
            console.log('✅ Record added successfully!');
            backupVault();
            menu();
          });
        });
        break;

      // List Records
      case '2':
        const records = db.listRecords();
        if (records.length === 0) console.log('No records found.');
        else records.forEach(r => console.log(`ID: ${r.id} | Name: ${r.name} | Value: ${r.value}`));
        menu();
        break;

      // Update Record
      case '3':
        rl.question('Enter record ID to update: ', id => {
          rl.question('New name: ', name => {
            rl.question('New value: ', value => {
              const updated = db.updateRecord(Number(id), name, value);
              console.log(updated ? '✅ Record updated!' : '❌ Record not found.');
              menu();
            });
          });
        });
        break;

      // Delete Record
      case '4':
        rl.question('Enter record ID to delete: ', id => {
          const deleted = db.deleteRecord(Number(id));
          console.log(deleted ? '🗑️ Record deleted!' : '❌ Record not found.');
          if (deleted) backupVault();
          menu();
        });
        break;

      // Search Records
      case '6':
        rl.question('Enter search keyword (name or ID): ', keyword => {
          const results = db.listRecords().filter(r =>
            r.name.toLowerCase().includes(keyword.toLowerCase()) ||
            r.id.toString() === keyword
          );
          if (results.length === 0) console.log('No records found.');
          else {
            console.log(`Found ${results.length} record(s):`);
            results.forEach(r => console.log(`ID: ${r.id} | Name: ${r.name} | Value: ${r.value}`));
          }
          menu();
        });
        break;

      // Sort Records
      case '7':
        rl.question('Sort by (name/date): ', field => {
          rl.question('Order (asc/desc): ', order => {
            const sorted = [...db.listRecords()];
            if (field.toLowerCase() === 'name') {
              sorted.sort((a, b) => a.name.localeCompare(b.name));
            } else if (field.toLowerCase() === 'date' && a.created) {
              sorted.sort((a, b) => new Date(a.created) - new Date(b.created));
            }
            if (order.toLowerCase() === 'desc') sorted.reverse();
            sorted.forEach(r => console.log(`ID: ${r.id} | Name: ${r.name} | Value: ${r.value}`));
            menu();
          });
        });
        break;

      // Export Data
      case '8':
        const exportFile = path.join(__dirname, 'export.txt');
        const data = db.listRecords();
        const header = `Exported at: ${new Date().toLocaleString()}\nTotal Records: ${data.length}\nFile: export.txt\n\n`;
        const content = data.map(r => `ID: ${r.id} | Name: ${r.name} | Value: ${r.value}`).join('\n');
        fs.writeFileSync(exportFile, header + content);
        console.log(`✅ Data exported successfully to ${exportFile}`);
        menu();
        break;

      // Vault Statistics
      case '9':
        const allRecords = db.listRecords();
        if (allRecords.length === 0) {
          console.log('No records found.');
        } else {
          const lastModified = new Date(Math.max(...allRecords.map(r => new Date(r.created || 0))));
          const longestName = allRecords.reduce((a, b) => a.name.length > b.name.length ? a : b);
          const dates = allRecords.map(r => new Date(r.created || 0));
          const earliest = new Date(Math.min(...dates));
          const latest = new Date(Math.max(...dates));
          console.log(`
Vault Statistics:
--------------------------
Total Records: ${allRecords.length}
Last Modified: ${lastModified.toLocaleString()}
Longest Name: ${longestName.name} (${longestName.name.length} characters)
Earliest Record: ${earliest.toLocaleDateString()}
Latest Record: ${latest.toLocaleDateString()}
          `);
        }
        menu();
        break;

      // Exit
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

