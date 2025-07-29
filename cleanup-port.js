#!/usr/bin/env node
import { execSync } from 'child_process';
import { promisify } from 'util';
import { exec } from 'child_process';

const execAsync = promisify(exec);

async function cleanupPort() {
    console.log('🧹 Cleaning up port 3000...');
    
    try {
        // Port ishlatayotgan processlarni topish
        const { stdout } = await execAsync('netstat -ano | findstr :3000');
        
        if (stdout.trim()) {
            console.log('📝 Found processes using port 3000');
            const lines = stdout.trim().split('\n');
            
            for (const line of lines) {
                const parts = line.trim().split(/\s+/);
                const pid = parts[parts.length - 1];
                
                if (pid && !isNaN(pid)) {
                    try {
                        // Birinchi marta odatiy usul
                        execSync(`taskkill //f //pid ${pid}`, { stdio: 'ignore' });
                        console.log(`✅ Killed process ${pid}`);
                    } catch (e) {
                        try {
                            // Ikkinchi marta Windows Task Kill
                            execSync(`wmic process where processid=${pid} delete`, { stdio: 'ignore' });
                            console.log(`✅ Force killed process ${pid} with WMIC`);
                        } catch (e2) {
                            try {
                                // Uchinchi marta PowerShell orqali
                                execSync(`powershell "Stop-Process -Id ${pid} -Force"`, { stdio: 'ignore' });
                                console.log(`✅ PowerShell killed process ${pid}`);
                            } catch (e3) {
                                console.log(`❌ Could not kill stubborn process ${pid}`);
                            }
                        }
                    }
                }
            }
            
            // Process o'lishini kutish
            console.log('⏳ Waiting for processes to terminate...');
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            // Final tekshirish va agar kerak bo'lsa, yana o'ldirish
            let attempts = 0;
            while (attempts < 3) {
                try {
                    const { stdout: checkResult } = await execAsync('netstat -ano | findstr :3000');
                    if (checkResult.trim()) {
                        console.log(`⚠️  Attempt ${attempts + 1}: Still processes running, forcing cleanup...`);
                        const lines = checkResult.trim().split('\n');
                        for (const line of lines) {
                            const parts = line.trim().split(/\s+/);
                            const pid = parts[parts.length - 1];
                            if (pid && !isNaN(pid)) {
                                try {
                                    execSync(`powershell "Stop-Process -Id ${pid} -Force"`, { stdio: 'ignore' });
                                    console.log(`🔥 PowerShell force killed ${pid}`);
                                } catch (e) {}
                            }
                        }
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        attempts++;
                    } else {
                        break;
                    }
                } catch (e) {
                    console.log('✅ Port 3000 is now completely free');
                    break;
                }
            }
            
        } else {
            console.log('✅ Port 3000 is already free');
        }
        
    } catch (error) {
        console.log('✅ Port 3000 is free (no processes found)');
    }
    
    console.log('🚀 Port cleanup completed!');
}

await cleanupPort();