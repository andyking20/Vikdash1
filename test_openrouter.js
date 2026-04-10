const fs = require('fs');

fetch('https://openrouter.ai/api/v1/models')
  .then(res => res.json())
  .then(data => {
    const freeModels = data.data.filter(m => m.pricing.prompt === '0' && m.pricing.completion === '0');
    fs.writeFileSync('./free_models.json', JSON.stringify(freeModels, null, 2));
    console.log(`Found ${freeModels.length} free models`);
    const trinityModels = data.data.filter(m => m.id.toLowerCase().includes('trinity') || m.name.toLowerCase().includes('trinity'));
    console.log('Trinity models:', trinityModels.map(m => m.id));
    
    // Also log all free model names/ids just to check which ones are working
    console.log('\nSample free models:');
    freeModels.slice(0, 15).forEach(m => console.log(m.id));
  })
  .catch(err => console.error(err));
