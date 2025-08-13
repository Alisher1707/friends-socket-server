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
                        execSync(`taskkill //f //pid ${pid}`, { stdio: 'ignore' });
                        console.log(`✅ Killed process ${pid}`);
                    } catch (e) {
                        try {
                            execSync(`powershell "Stop-Process -Id ${pid} -Force"`, { stdio: 'ignore' });
                            console.log(`✅ PowerShell killed process ${pid}`);
                        } catch (e2) {
                            console.log(`❌ Could not kill process ${pid}`);
                        }
                    }
                }
            }
            
            // Process o'lishini kutish
            console.log('⏳ Waiting for processes to terminate...');
            await new Promise(resolve => setTimeout(resolve, 3000));
            
            // Final check
            await new Promise(resolve => setTimeout(resolve, 1000));
            try {
                const { stdout: checkResult } = await execAsync('netstat -ano | findstr :3000');
                if (checkResult.trim()) {
                    console.log('⚠️  Some processes still running, but should clear shortly');
                }
            } catch (e) {
                console.log('✅ Port 3000 is now free');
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