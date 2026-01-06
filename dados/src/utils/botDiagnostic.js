/**
 * Sistema de Diagnóstico Completo do Bot
 * Realiza testes extensivos em todos os sistemas do bot
 * Para uso exclusivo do dono
 */

import fs from 'fs';
import fsPromises from 'fs/promises';
import path from 'path';
import os from 'os';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cores/Emojis para status
const STATUS = {
  OK: '✅',
  WARN: '⚠️',
  ERROR: '❌',
  INFO: 'ℹ️',
  LOADING: '🔄',
  CRITICAL: '🚨'
};

/**
 * Classe principal do sistema de diagnóstico
 */
class BotDiagnostic {
  constructor() {
    this.results = {
      timestamp: null,
      duration: 0,
      summary: { ok: 0, warn: 0, error: 0, critical: 0 },
      categories: {}
    };
    this.startTime = 0;
    this.testsRun = 0;
    this.errors = [];
    this.warnings = [];
  }

  /**
   * Inicia o diagnóstico completo
   */
  async runFullDiagnostic(options = {}) {
    this.startTime = Date.now();
    this.results.timestamp = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    
    const {
      testModules = true,
      testDatabase = true,
      testFiles = true,
      testSystem = true,
      testConnections = true,
      testCommands = true,
      testPermissions = true,
      verbose = false
    } = options;

    try {
      // 1. Diagnóstico do Sistema
      if (testSystem) {
        await this.runSystemDiagnostic();
      }

      // 2. Diagnóstico de Arquivos
      if (testFiles) {
        await this.runFilesDiagnostic();
      }

      // 3. Diagnóstico do Banco de Dados
      if (testDatabase) {
        await this.runDatabaseDiagnostic();
      }

      // 4. Diagnóstico de Módulos
      if (testModules) {
        await this.runModulesDiagnostic();
      }

      // 5. Diagnóstico de Conexões
      if (testConnections) {
        await this.runConnectionsDiagnostic();
      }

      // 6. Diagnóstico de Comandos
      if (testCommands) {
        await this.runCommandsDiagnostic();
      }

      // 7. Diagnóstico de Permissões
      if (testPermissions) {
        await this.runPermissionsDiagnostic();
      }

      this.results.duration = Date.now() - this.startTime;
      return this.generateReport(verbose);

    } catch (error) {
      this.addResult('diagnostic', 'Execução do Diagnóstico', STATUS.CRITICAL, `Erro fatal: ${error.message}`);
      this.results.duration = Date.now() - this.startTime;
      return this.generateReport(verbose);
    }
  }

  /**
   * Adiciona um resultado de teste
   */
  addResult(category, test, status, details = '', extra = null) {
    if (!this.results.categories[category]) {
      this.results.categories[category] = {
        name: this.getCategoryName(category),
        tests: [],
        summary: { ok: 0, warn: 0, error: 0, critical: 0 }
      };
    }

    const result = { test, status, details, extra, timestamp: Date.now() };
    this.results.categories[category].tests.push(result);
    this.testsRun++;

    // Atualiza contadores
    if (status === STATUS.OK) {
      this.results.summary.ok++;
      this.results.categories[category].summary.ok++;
    } else if (status === STATUS.WARN) {
      this.results.summary.warn++;
      this.results.categories[category].summary.warn++;
      this.warnings.push({ category, test, details });
    } else if (status === STATUS.ERROR) {
      this.results.summary.error++;
      this.results.categories[category].summary.error++;
      this.errors.push({ category, test, details });
    } else if (status === STATUS.CRITICAL) {
      this.results.summary.critical++;
      this.results.categories[category].summary.critical++;
      this.errors.push({ category, test, details, critical: true });
    }
  }

  /**
   * Retorna nome amigável da categoria
   */
  getCategoryName(category) {
    const names = {
      'system': '🖥️ Sistema',
      'files': '📁 Arquivos',
      'database': '💾 Banco de Dados',
      'modules': '📦 Módulos',
      'connections': '🌐 Conexões',
      'commands': '⚡ Comandos',
      'permissions': '🔒 Permissões',
      'diagnostic': '🔧 Diagnóstico'
    };
    return names[category] || category;
  }

  // ═══════════════════════════════════════════════════════════════════
  // DIAGNÓSTICO DO SISTEMA
  // ═══════════════════════════════════════════════════════════════════

  async runSystemDiagnostic() {
    const category = 'system';

    // Memória RAM
    try {
      const memUsage = process.memoryUsage();
      const heapUsedMB = (memUsage.heapUsed / 1024 / 1024).toFixed(2);
      const heapTotalMB = (memUsage.heapTotal / 1024 / 1024).toFixed(2);
      const heapPercent = ((memUsage.heapUsed / memUsage.heapTotal) * 100).toFixed(1);
      
      const systemTotal = os.totalmem();
      const systemFree = os.freemem();
      const systemUsed = systemTotal - systemFree;
      const systemPercent = ((systemUsed / systemTotal) * 100).toFixed(1);

      if (parseFloat(heapPercent) > 90) {
        this.addResult(category, 'Memória Heap', STATUS.CRITICAL, 
          `${heapUsedMB}MB / ${heapTotalMB}MB (${heapPercent}%) - CRÍTICO!`);
      } else if (parseFloat(heapPercent) > 75) {
        this.addResult(category, 'Memória Heap', STATUS.WARN, 
          `${heapUsedMB}MB / ${heapTotalMB}MB (${heapPercent}%) - Alto consumo`);
      } else {
        this.addResult(category, 'Memória Heap', STATUS.OK, 
          `${heapUsedMB}MB / ${heapTotalMB}MB (${heapPercent}%)`);
      }

      if (parseFloat(systemPercent) > 90) {
        this.addResult(category, 'Memória do Sistema', STATUS.WARN, 
          `${(systemUsed / 1024 / 1024 / 1024).toFixed(2)}GB usado de ${(systemTotal / 1024 / 1024 / 1024).toFixed(2)}GB (${systemPercent}%)`);
      } else {
        this.addResult(category, 'Memória do Sistema', STATUS.OK, 
          `${(systemUsed / 1024 / 1024 / 1024).toFixed(2)}GB usado de ${(systemTotal / 1024 / 1024 / 1024).toFixed(2)}GB (${systemPercent}%)`);
      }
    } catch (error) {
      this.addResult(category, 'Memória', STATUS.ERROR, `Erro ao verificar: ${error.message}`);
    }

    // CPU
    try {
      const cpus = os.cpus();
      const cpuModel = cpus[0]?.model || 'Desconhecido';
      const cpuCores = cpus.length;
      const loadAvg = os.loadaverage();
      const load1m = loadAvg[0].toFixed(2);
      const loadPercent = ((loadAvg[0] / cpuCores) * 100).toFixed(1);

      if (parseFloat(loadPercent) > 80) {
        this.addResult(category, 'CPU', STATUS.WARN, 
          `${cpuModel} (${cpuCores} cores) - Carga: ${load1m} (${loadPercent}%)`);
      } else {
        this.addResult(category, 'CPU', STATUS.OK, 
          `${cpuModel} (${cpuCores} cores) - Carga: ${load1m} (${loadPercent}%)`);
      }
    } catch (error) {
      this.addResult(category, 'CPU', STATUS.ERROR, `Erro ao verificar: ${error.message}`);
    }

    // Disco
    try {
      const diskInfo = await this.getDiskInfo();
      if (diskInfo.used) {
        const usedPercent = parseFloat(diskInfo.usedPercent);
        if (usedPercent > 90) {
          this.addResult(category, 'Disco', STATUS.CRITICAL, 
            `${diskInfo.used}GB de ${diskInfo.total}GB usado (${diskInfo.usedPercent}%) - CRÍTICO!`);
        } else if (usedPercent > 75) {
          this.addResult(category, 'Disco', STATUS.WARN, 
            `${diskInfo.used}GB de ${diskInfo.total}GB usado (${diskInfo.usedPercent}%)`);
        } else {
          this.addResult(category, 'Disco', STATUS.OK, 
            `${diskInfo.used}GB de ${diskInfo.total}GB usado (${diskInfo.usedPercent}%)`);
        }
      } else {
        this.addResult(category, 'Disco', STATUS.WARN, 'Não foi possível obter informações');
      }
    } catch (error) {
      this.addResult(category, 'Disco', STATUS.ERROR, `Erro ao verificar: ${error.message}`);
    }

    // Uptime
    try {
      const uptimeSeconds = process.uptime();
      const uptimeFormatted = this.formatUptime(uptimeSeconds);
      this.addResult(category, 'Uptime do Bot', STATUS.OK, uptimeFormatted);
    } catch (error) {
      this.addResult(category, 'Uptime', STATUS.ERROR, `Erro ao verificar: ${error.message}`);
    }

    // Node.js Version
    try {
      const nodeVersion = process.version;
      const majorVersion = parseInt(nodeVersion.replace('v', '').split('.')[0]);
      if (majorVersion < 18) {
        this.addResult(category, 'Node.js', STATUS.WARN, 
          `${nodeVersion} - Recomendado usar v18+`);
      } else {
        this.addResult(category, 'Node.js', STATUS.OK, nodeVersion);
      }
    } catch (error) {
      this.addResult(category, 'Node.js', STATUS.ERROR, `Erro ao verificar: ${error.message}`);
    }

    // Plataforma
    try {
      const platform = `${os.platform()} ${os.release()} (${os.arch()})`;
      this.addResult(category, 'Plataforma', STATUS.OK, platform);
    } catch (error) {
      this.addResult(category, 'Plataforma', STATUS.ERROR, `Erro ao verificar: ${error.message}`);
    }

    // Event Loop Lag
    try {
      const lagStart = Date.now();
      await new Promise(resolve => setImmediate(resolve));
      const lag = Date.now() - lagStart;
      if (lag > 100) {
        this.addResult(category, 'Event Loop Lag', STATUS.WARN, `${lag}ms - Alto`);
      } else {
        this.addResult(category, 'Event Loop Lag', STATUS.OK, `${lag}ms`);
      }
    } catch (error) {
      this.addResult(category, 'Event Loop Lag', STATUS.ERROR, `Erro ao verificar: ${error.message}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // DIAGNÓSTICO DE ARQUIVOS
  // ═══════════════════════════════════════════════════════════════════

  async runFilesDiagnostic() {
    const category = 'files';
    const baseDir = path.join(__dirname, '../..');

    // Diretórios essenciais
    const essentialDirs = [
      { path: 'database', name: 'Banco de Dados' },
      { path: 'database/grupos', name: 'Dados de Grupos' },
      { path: 'database/users', name: 'Dados de Usuários' },
      { path: 'database/dono', name: 'Dados do Dono' },
      { path: 'logs', name: 'Logs' },
      { path: 'midias', name: 'Mídias' },
      { path: 'src', name: 'Código Fonte' },
      { path: 'src/funcs', name: 'Funções' },
      { path: 'src/menus', name: 'Menus' },
      { path: 'src/utils', name: 'Utilitários' }
    ];

    for (const dir of essentialDirs) {
      const fullPath = path.join(baseDir, dir.path);
      try {
        await fsPromises.access(fullPath);
        const stats = await fsPromises.stat(fullPath);
        if (stats.isDirectory()) {
          const files = await fsPromises.readdir(fullPath);
          this.addResult(category, `Diretório: ${dir.name}`, STATUS.OK, 
            `${files.length} itens`);
        } else {
          this.addResult(category, `Diretório: ${dir.name}`, STATUS.WARN, 
            'Existe mas não é um diretório');
        }
      } catch (error) {
        if (error.code === 'ENOENT') {
          this.addResult(category, `Diretório: ${dir.name}`, STATUS.ERROR, 'Não encontrado');
        } else {
          this.addResult(category, `Diretório: ${dir.name}`, STATUS.ERROR, error.message);
        }
      }
    }

    // Arquivos essenciais
    const essentialFiles = [
      { path: 'src/index.js', name: 'Index Principal' },
      { path: 'src/connect.js', name: 'Conexão' },
      { path: 'src/funcs/exports.js', name: 'Exports de Módulos' },
      { path: 'src/utils/database.js', name: 'Database Utils' },
      { path: 'src/utils/helpers.js', name: 'Helpers' },
      { path: 'database/config.json', name: 'Configuração' },
      { path: 'package.json', name: 'Package.json' }
    ];

    for (const file of essentialFiles) {
      const fullPath = path.join(baseDir, file.path);
      try {
        const stats = await fsPromises.stat(fullPath);
        const sizeKB = (stats.size / 1024).toFixed(2);
        this.addResult(category, `Arquivo: ${file.name}`, STATUS.OK, 
          `${sizeKB}KB`);
      } catch (error) {
        if (error.code === 'ENOENT') {
          this.addResult(category, `Arquivo: ${file.name}`, STATUS.ERROR, 'Não encontrado');
        } else {
          this.addResult(category, `Arquivo: ${file.name}`, STATUS.ERROR, error.message);
        }
      }
    }

    // Verificar arquivos temporários
    const tempDir = path.join(baseDir, '../temp');
    try {
      if (fs.existsSync(tempDir)) {
        const tempFiles = await fsPromises.readdir(tempDir);
        let totalSize = 0;
        for (const file of tempFiles) {
          try {
            const stats = await fsPromises.stat(path.join(tempDir, file));
            totalSize += stats.size;
          } catch (e) {}
        }
        const sizeMB = (totalSize / 1024 / 1024).toFixed(2);
        if (parseFloat(sizeMB) > 500) {
          this.addResult(category, 'Arquivos Temporários', STATUS.WARN, 
            `${tempFiles.length} arquivos (${sizeMB}MB) - Considere limpar`);
        } else {
          this.addResult(category, 'Arquivos Temporários', STATUS.OK, 
            `${tempFiles.length} arquivos (${sizeMB}MB)`);
        }
      }
    } catch (error) {
      this.addResult(category, 'Arquivos Temporários', STATUS.INFO, 'Diretório não encontrado');
    }

    // Permissões de escrita
    try {
      const testFile = path.join(baseDir, 'database', '.write_test_' + Date.now());
      await fsPromises.writeFile(testFile, 'test');
      await fsPromises.unlink(testFile);
      this.addResult(category, 'Permissão de Escrita', STATUS.OK, 'Database gravável');
    } catch (error) {
      this.addResult(category, 'Permissão de Escrita', STATUS.CRITICAL, 
        'Sem permissão para escrever no database!');
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // DIAGNÓSTICO DO BANCO DE DADOS
  // ═══════════════════════════════════════════════════════════════════

  async runDatabaseDiagnostic() {
    const category = 'database';
    const databaseDir = path.join(__dirname, '../../database');

    // Arquivos JSON do banco
    const dbFiles = [
      { path: 'config.json', name: 'Configuração', required: true },
      { path: 'leveling.json', name: 'Níveis/XP', required: false },
      { path: 'economy.json', name: 'Economia RPG', required: false },
      { path: 'dono/premium.json', name: 'Premium', required: false },
      { path: 'dono/bangp.json', name: 'Grupos Banidos', required: false },
      { path: 'custom_autoresponses.json', name: 'Auto-Respostas', required: false },
      { path: 'custom_commands.json', name: 'Comandos Custom', required: false },
      { path: 'menu_design.json', name: 'Design do Menu', required: false },
      { path: 'cmd_limits.json', name: 'Limites de Comandos', required: false },
      { path: 'global_blacklist.json', name: 'Blacklist Global', required: false }
    ];

    for (const file of dbFiles) {
      const fullPath = path.join(databaseDir, file.path);
      try {
        const content = await fsPromises.readFile(fullPath, 'utf-8');
        const parsed = JSON.parse(content);
        const keys = Object.keys(parsed);
        const sizeKB = (content.length / 1024).toFixed(2);
        
        this.addResult(category, file.name, STATUS.OK, 
          `${sizeKB}KB, ${keys.length} chaves`);
      } catch (error) {
        if (error.code === 'ENOENT') {
          if (file.required) {
            this.addResult(category, file.name, STATUS.ERROR, 'Arquivo obrigatório não encontrado');
          } else {
            this.addResult(category, file.name, STATUS.INFO, 'Não existe (será criado quando necessário)');
          }
        } else if (error instanceof SyntaxError) {
          this.addResult(category, file.name, STATUS.CRITICAL, 
            'JSON corrompido ou inválido!');
        } else {
          this.addResult(category, file.name, STATUS.ERROR, error.message);
        }
      }
    }

    // Contar grupos
    const gruposDir = path.join(databaseDir, 'grupos');
    try {
      if (fs.existsSync(gruposDir)) {
        const grupos = await fsPromises.readdir(gruposDir);
        const groupJsons = grupos.filter(f => f.endsWith('.json'));
        let corruptedGroups = 0;
        
        // Verificar integridade de alguns grupos aleatórios
        const sampleSize = Math.min(10, groupJsons.length);
        const sample = groupJsons.sort(() => Math.random() - 0.5).slice(0, sampleSize);
        
        for (const groupFile of sample) {
          try {
            const content = await fsPromises.readFile(path.join(gruposDir, groupFile), 'utf-8');
            JSON.parse(content);
          } catch (e) {
            corruptedGroups++;
          }
        }
        
        if (corruptedGroups > 0) {
          this.addResult(category, 'Dados de Grupos', STATUS.WARN, 
            `${groupJsons.length} grupos (${corruptedGroups}/${sampleSize} com problemas na amostra)`);
        } else {
          this.addResult(category, 'Dados de Grupos', STATUS.OK, 
            `${groupJsons.length} grupos registrados`);
        }
      }
    } catch (error) {
      this.addResult(category, 'Dados de Grupos', STATUS.ERROR, error.message);
    }

    // Contar usuários
    const usersDir = path.join(databaseDir, 'users');
    try {
      if (fs.existsSync(usersDir)) {
        const users = await fsPromises.readdir(usersDir);
        const userJsons = users.filter(f => f.endsWith('.json'));
        this.addResult(category, 'Dados de Usuários', STATUS.OK, 
          `${userJsons.length} usuários registrados`);
      }
    } catch (error) {
      this.addResult(category, 'Dados de Usuários', STATUS.ERROR, error.message);
    }

    // Verificar economia
    try {
      const economyPath = path.join(databaseDir, 'economy.json');
      if (fs.existsSync(economyPath)) {
        const economy = JSON.parse(await fsPromises.readFile(economyPath, 'utf-8'));
        const userCount = Object.keys(economy.users || {}).length;
        const shopItems = Object.keys(economy.shop || {}).length;
        this.addResult(category, 'Sistema de Economia', STATUS.OK, 
          `${userCount} usuários, ${shopItems} itens na loja`);
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        this.addResult(category, 'Sistema de Economia', STATUS.CRITICAL, 'JSON corrompido!');
      }
    }

    // Verificar leveling
    try {
      const levelingPath = path.join(databaseDir, 'leveling.json');
      if (fs.existsSync(levelingPath)) {
        const leveling = JSON.parse(await fsPromises.readFile(levelingPath, 'utf-8'));
        const userCount = Object.keys(leveling).length;
        this.addResult(category, 'Sistema de Níveis', STATUS.OK, 
          `${userCount} usuários com XP`);
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        this.addResult(category, 'Sistema de Níveis', STATUS.CRITICAL, 'JSON corrompido!');
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // DIAGNÓSTICO DE MÓDULOS
  // ═══════════════════════════════════════════════════════════════════

  async runModulesDiagnostic() {
    const category = 'modules';

    // Módulos de download
    const downloadModules = [
      'youtube', 'tiktok', 'pinterest', 'igdl', 'spotify', 
      'soundcloud', 'facebook', 'vimeo', 'twitch', 'reddit',
      'dailymotion', 'streamable', 'bandcamp', 'alldl'
    ];

    for (const moduleName of downloadModules) {
      try {
        const modulePath = path.join(__dirname, '../funcs/downloads', `${moduleName}.js`);
        if (fs.existsSync(modulePath)) {
          // Tenta importar o módulo
          const module = await import(modulePath);
          if (module.default || Object.keys(module).length > 0) {
            this.addResult(category, `Download: ${moduleName}`, STATUS.OK, 'Carregado');
          } else {
            this.addResult(category, `Download: ${moduleName}`, STATUS.WARN, 'Vazio');
          }
        } else {
          this.addResult(category, `Download: ${moduleName}`, STATUS.ERROR, 'Não encontrado');
        }
      } catch (error) {
        this.addResult(category, `Download: ${moduleName}`, STATUS.ERROR, 
          `Erro ao carregar: ${error.message.substring(0, 50)}`);
      }
    }

    // Módulos de utilidades
    const utilModules = [
      { name: 'sticker', file: 'sticker.js' },
      { name: 'emojimix', file: 'emojimix.js' },
      { name: 'tictactoe', file: 'tictactoe.js' },
      { name: 'connect4', file: 'connect4.js' },
      { name: 'uno', file: 'uno.js' },
      { name: 'memoria', file: 'memoria.js' },
      { name: 'achievements', file: 'achievements.js' },
      { name: 'gifts', file: 'gifts.js' },
      { name: 'reputation', file: 'reputation.js' },
      { name: 'qrcode', file: 'qrcode.js' },
      { name: 'notes', file: 'notes.js' },
      { name: 'calculator', file: 'calculator.js' },
      { name: 'audioEdit', file: 'audioEdit.js' },
      { name: 'relationships', file: 'relationships.js' },
      { name: 'transmissao', file: 'transmissao.js' }
    ];

    for (const mod of utilModules) {
      try {
        const modulePath = path.join(__dirname, '../funcs/utils', mod.file);
        if (fs.existsSync(modulePath)) {
          this.addResult(category, `Util: ${mod.name}`, STATUS.OK, 'Disponível');
        } else {
          this.addResult(category, `Util: ${mod.name}`, STATUS.WARN, 'Não encontrado');
        }
      } catch (error) {
        this.addResult(category, `Util: ${mod.name}`, STATUS.ERROR, error.message);
      }
    }

    // Módulos privados (IA, antipalavra, etc)
    const privateModules = [
      { name: 'IA Principal', file: 'ia.js' },
      { name: 'IA Expandida', file: 'iaExpanded.js' },
      { name: 'Anti-Palavra', file: 'antipalavra.js' },
      { name: 'Anti-Tóxico', file: 'antitoxic.js' },
      { name: 'Temu Scammer', file: 'temuScammer.js' }
    ];

    for (const mod of privateModules) {
      try {
        const modulePath = path.join(__dirname, '../funcs/private', mod.file);
        if (fs.existsSync(modulePath)) {
          this.addResult(category, `Private: ${mod.name}`, STATUS.OK, 'Disponível');
        } else {
          this.addResult(category, `Private: ${mod.name}`, STATUS.WARN, 'Não encontrado');
        }
      } catch (error) {
        this.addResult(category, `Private: ${mod.name}`, STATUS.ERROR, error.message);
      }
    }

    // Menus
    const menuModules = [
      'menu', 'menuadm', 'menubn', 'menudono', 'menumemb',
      'menudown', 'menufig', 'menuia', 'menurpg', 'menuvip',
      'menubuscas', 'ferramentas', 'alteradores'
    ];

    for (const menuName of menuModules) {
      try {
        const menuPath = path.join(__dirname, '../menus', `${menuName}.js`);
        if (fs.existsSync(menuPath)) {
          this.addResult(category, `Menu: ${menuName}`, STATUS.OK, 'Disponível');
        } else {
          this.addResult(category, `Menu: ${menuName}`, STATUS.WARN, 'Não encontrado');
        }
      } catch (error) {
        this.addResult(category, `Menu: ${menuName}`, STATUS.ERROR, error.message);
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // DIAGNÓSTICO DE CONEXÕES
  // ═══════════════════════════════════════════════════════════════════

  async runConnectionsDiagnostic() {
    const category = 'connections';

    // Teste de conectividade geral
    try {
      const start = Date.now();
      const response = await fetch('https://www.google.com', { 
        method: 'HEAD',
        timeout: 5000 
      });
      const latency = Date.now() - start;
      
      if (response.ok) {
        this.addResult(category, 'Internet', STATUS.OK, `Conectado (${latency}ms)`);
      } else {
        this.addResult(category, 'Internet', STATUS.WARN, 'Resposta incomum');
      }
    } catch (error) {
      this.addResult(category, 'Internet', STATUS.ERROR, 'Sem conexão com a internet');
    }

    // Teste WhatsApp Web
    try {
      const start = Date.now();
      const response = await fetch('https://web.whatsapp.com', { 
        method: 'HEAD',
        timeout: 5000 
      });
      const latency = Date.now() - start;
      
      if (response.ok || response.status === 302) {
        this.addResult(category, 'WhatsApp Web', STATUS.OK, `Acessível (${latency}ms)`);
      } else {
        this.addResult(category, 'WhatsApp Web', STATUS.WARN, `Status: ${response.status}`);
      }
    } catch (error) {
      this.addResult(category, 'WhatsApp Web', STATUS.ERROR, 'Inacessível');
    }

    // Verificar API Key (se existir)
    try {
      const configPath = path.join(__dirname, '../../database/config.json');
      if (fs.existsSync(configPath)) {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        if (config.KeyCog) {
          const keyPreview = config.KeyCog.substring(0, 8) + '...';
          this.addResult(category, 'API Key Cognima', STATUS.OK, `Configurada (${keyPreview})`);
        } else {
          this.addResult(category, 'API Key Cognima', STATUS.WARN, 'Não configurada');
        }
      }
    } catch (error) {
      this.addResult(category, 'API Key Cognima', STATUS.ERROR, error.message);
    }

    // DNS Resolution
    try {
      const { promisify } = await import('util');
      const dns = await import('dns');
      const lookup = promisify(dns.lookup);
      const start = Date.now();
      await lookup('google.com');
      const latency = Date.now() - start;
      this.addResult(category, 'Resolução DNS', STATUS.OK, `Funcionando (${latency}ms)`);
    } catch (error) {
      this.addResult(category, 'Resolução DNS', STATUS.ERROR, 'Falha na resolução DNS');
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // DIAGNÓSTICO DE COMANDOS
  // ═══════════════════════════════════════════════════════════════════

  async runCommandsDiagnostic() {
    const category = 'commands';

    try {
      // Ler o arquivo index.js para analisar os comandos
      const indexPath = path.join(__dirname, '../index.js');
      const indexContent = await fsPromises.readFile(indexPath, 'utf-8');

      // Contar cases do switch
      const caseMatches = indexContent.match(/case\s+[`'"](\w+)[`'"]\s*:/g) || [];
      const uniqueCommands = new Set(caseMatches.map(m => m.match(/[`'"](\w+)[`'"]/)?.[1]).filter(Boolean));
      
      this.addResult(category, 'Total de Cases', STATUS.OK, 
        `${uniqueCommands.size} comandos únicos detectados`);

      // Detectar cases duplicados
      const allCases = caseMatches.map(m => m.match(/[`'"](\w+)[`'"]/)?.[1]).filter(Boolean);
      const duplicates = allCases.filter((item, index) => allCases.indexOf(item) !== index);
      const uniqueDuplicates = [...new Set(duplicates)];
      
      if (uniqueDuplicates.length > 0) {
        // Filtrar duplicatas intencionais (aliases)
        const intentionalAliases = ['menu', 'ajuda', 'help', 'play', 'musica']; // exemplos
        const realDuplicates = uniqueDuplicates.filter(d => !intentionalAliases.includes(d));
        
        if (realDuplicates.length > 5) {
          this.addResult(category, 'Cases Duplicados', STATUS.WARN, 
            `${uniqueDuplicates.length} (podem ser aliases intencionais)`);
        } else {
          this.addResult(category, 'Cases Duplicados', STATUS.OK, 
            `${uniqueDuplicates.length} (aliases intencionais)`);
        }
      } else {
        this.addResult(category, 'Cases Duplicados', STATUS.OK, 'Nenhum');
      }

      // Verificar breaks faltando (análise básica)
      const caseBlocks = indexContent.split(/case\s+[`'"]\w+[`'"]\s*:/);
      let potentialFallthrough = 0;
      
      for (let i = 1; i < caseBlocks.length - 1; i++) {
        const block = caseBlocks[i];
        // Se não tem break, return, throw ou é seguido diretamente por outro case
        if (!block.match(/\b(break|return|throw)\b/) && !block.match(/^\s*$/)) {
          // Verifica se é um case intencional sem break (alias)
          if (block.length > 100) { // Bloco grande sem break
            potentialFallthrough++;
          }
        }
      }

      if (potentialFallthrough > 10) {
        this.addResult(category, 'Cases sem Break', STATUS.WARN, 
          `${potentialFallthrough} potenciais (verificar manualmente)`);
      } else {
        this.addResult(category, 'Cases sem Break', STATUS.OK, 
          `${potentialFallthrough} (dentro do normal)`);
      }

      // Verificar try-catch
      const tryMatches = indexContent.match(/try\s*{/g) || [];
      const catchMatches = indexContent.match(/catch\s*\(/g) || [];
      
      if (tryMatches.length !== catchMatches.length) {
        this.addResult(category, 'Try-Catch', STATUS.WARN, 
          `${tryMatches.length} try, ${catchMatches.length} catch - Pode haver desbalanceamento`);
      } else {
        this.addResult(category, 'Try-Catch', STATUS.OK, 
          `${tryMatches.length} blocos try-catch`);
      }

      // Verificar comandos personalizados
      try {
        const customCmdsPath = path.join(__dirname, '../../database/custom_commands.json');
        if (fs.existsSync(customCmdsPath)) {
          const customCmds = JSON.parse(await fsPromises.readFile(customCmdsPath, 'utf-8'));
          const cmdCount = (customCmds.commands || []).length;
          this.addResult(category, 'Comandos Personalizados', STATUS.OK, 
            `${cmdCount} comandos custom`);
        }
      } catch (e) {}

      // Verificar aliases
      try {
        const aliasesPath = path.join(__dirname, '../../database/command_aliases.json');
        if (fs.existsSync(aliasesPath)) {
          const aliases = JSON.parse(await fsPromises.readFile(aliasesPath, 'utf-8'));
          const aliasCount = (aliases.aliases || []).length;
          this.addResult(category, 'Aliases de Comandos', STATUS.OK, 
            `${aliasCount} aliases configurados`);
        }
      } catch (e) {}

    } catch (error) {
      this.addResult(category, 'Análise de Comandos', STATUS.ERROR, 
        `Erro: ${error.message}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // DIAGNÓSTICO DE PERMISSÕES
  // ═══════════════════════════════════════════════════════════════════

  async runPermissionsDiagnostic() {
    const category = 'permissions';
    const baseDir = path.join(__dirname, '../..');

    // Permissão de leitura/escrita em diretórios críticos
    const criticalDirs = [
      { path: 'database', name: 'Database' },
      { path: 'logs', name: 'Logs' },
      { path: '../temp', name: 'Temp' }
    ];

    for (const dir of criticalDirs) {
      const fullPath = path.join(baseDir, dir.path);
      try {
        // Teste de leitura
        await fsPromises.access(fullPath, fs.constants.R_OK);
        // Teste de escrita
        await fsPromises.access(fullPath, fs.constants.W_OK);
        this.addResult(category, `${dir.name} (R/W)`, STATUS.OK, 'Leitura e escrita OK');
      } catch (error) {
        if (error.code === 'ENOENT') {
          this.addResult(category, `${dir.name} (R/W)`, STATUS.WARN, 'Diretório não existe');
        } else if (error.code === 'EACCES') {
          this.addResult(category, `${dir.name} (R/W)`, STATUS.CRITICAL, 'Sem permissão!');
        } else {
          this.addResult(category, `${dir.name} (R/W)`, STATUS.ERROR, error.message);
        }
      }
    }

    // Verificar permissões de execução em scripts
    const scripts = [
      { path: 'src/index.js', name: 'Index' },
      { path: 'src/connect.js', name: 'Connect' }
    ];

    for (const script of scripts) {
      const fullPath = path.join(baseDir, script.path);
      try {
        const stats = await fsPromises.stat(fullPath);
        const mode = stats.mode.toString(8);
        this.addResult(category, `${script.name} (modo)`, STATUS.OK, `Mode: ${mode}`);
      } catch (error) {
        this.addResult(category, `${script.name} (modo)`, STATUS.ERROR, error.message);
      }
    }

    // Verificar se o processo está rodando como root (não recomendado)
    try {
      if (process.getuid && process.getuid() === 0) {
        this.addResult(category, 'Usuário Root', STATUS.WARN, 
          'Bot está rodando como root - não recomendado');
      } else {
        this.addResult(category, 'Usuário Root', STATUS.OK, 
          'Rodando como usuário normal');
      }
    } catch (e) {
      // Windows não tem getuid
      this.addResult(category, 'Usuário Root', STATUS.INFO, 'N/A (Windows)');
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // UTILITÁRIOS
  // ═══════════════════════════════════════════════════════════════════

  async getDiskInfo() {
    try {
      const platform = os.platform();
      if (platform === 'linux' || platform === 'darwin') {
        const output = execSync('df -h / | tail -1', { encoding: 'utf8' });
        const parts = output.trim().split(/\s+/);
        return {
          total: parts[1],
          used: parts[2],
          available: parts[3],
          usedPercent: parts[4].replace('%', '')
        };
      }
      return {};
    } catch (error) {
      return {};
    }
  }

  formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);

    return parts.join(' ');
  }

  // ═══════════════════════════════════════════════════════════════════
  // GERAÇÃO DO RELATÓRIO
  // ═══════════════════════════════════════════════════════════════════

  generateReport(verbose = false) {
    const { summary, categories, timestamp, duration } = this.results;
    const total = summary.ok + summary.warn + summary.error + summary.critical;

    // Determinar status geral
    let overallStatus = '✅ SAUDÁVEL';
    let overallEmoji = '💚';
    
    if (summary.critical > 0) {
      overallStatus = '🚨 CRÍTICO';
      overallEmoji = '💔';
    } else if (summary.error > 0) {
      overallStatus = '❌ PROBLEMAS DETECTADOS';
      overallEmoji = '🧡';
    } else if (summary.warn > 0) {
      overallStatus = '⚠️ ATENÇÃO NECESSÁRIA';
      overallEmoji = '💛';
    }

    // Cabeçalho
    let report = `╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃   ${overallEmoji} *DIAGNÓSTICO DO BOT* ${overallEmoji}   
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

📊 *Status Geral:* ${overallStatus}
📅 *Data:* ${timestamp}
⏱️ *Duração:* ${(duration / 1000).toFixed(2)}s
🧪 *Testes:* ${total}

╭───── 📈 *RESUMO* ─────╮
┃ ${STATUS.OK} Sucesso: ${summary.ok}
┃ ${STATUS.WARN} Avisos: ${summary.warn}
┃ ${STATUS.ERROR} Erros: ${summary.error}
┃ ${STATUS.CRITICAL} Críticos: ${summary.critical}
╰──────────────────────╯

`;

    // Categorias
    for (const [categoryKey, categoryData] of Object.entries(categories)) {
      const catSummary = categoryData.summary;
      let catStatus = STATUS.OK;
      if (catSummary.critical > 0) catStatus = STATUS.CRITICAL;
      else if (catSummary.error > 0) catStatus = STATUS.ERROR;
      else if (catSummary.warn > 0) catStatus = STATUS.WARN;

      report += `╭─ ${categoryData.name} ${catStatus}\n`;
      
      if (verbose) {
        // Modo detalhado - mostrar todos os testes
        for (const test of categoryData.tests) {
          report += `┃ ${test.status} ${test.test}\n`;
          if (test.details) {
            report += `┃   └ ${test.details}\n`;
          }
        }
      } else {
        // Modo resumido - mostrar apenas problemas
        const problems = categoryData.tests.filter(t => 
          t.status === STATUS.WARN || t.status === STATUS.ERROR || t.status === STATUS.CRITICAL
        );
        
        if (problems.length > 0) {
          for (const test of problems) {
            report += `┃ ${test.status} ${test.test}\n`;
            if (test.details) {
              report += `┃   └ ${test.details}\n`;
            }
          }
        } else {
          report += `┃ Todos os ${categoryData.tests.length} testes passaram!\n`;
        }
      }
      
      report += `╰────────────────────────\n\n`;
    }

    // Problemas críticos e erros
    if (this.errors.length > 0) {
      report += `╭───── 🚨 *PROBLEMAS ENCONTRADOS* ─────╮\n`;
      for (const error of this.errors.slice(0, 10)) {
        const prefix = error.critical ? STATUS.CRITICAL : STATUS.ERROR;
        report += `┃ ${prefix} [${error.category}] ${error.test}\n`;
        report += `┃   └ ${error.details}\n`;
      }
      if (this.errors.length > 10) {
        report += `┃ ... e mais ${this.errors.length - 10} erros\n`;
      }
      report += `╰─────────────────────────────────────╯\n\n`;
    }

    // Recomendações
    if (summary.warn > 0 || summary.error > 0 || summary.critical > 0) {
      report += `╭───── 💡 *RECOMENDAÇÕES* ─────╮\n`;
      
      if (summary.critical > 0) {
        report += `┃ 🔴 Corrija os itens CRÍTICOS imediatamente!\n`;
      }
      if (summary.error > 0) {
        report += `┃ 🟠 Verifique os erros para evitar falhas.\n`;
      }
      if (summary.warn > 0) {
        report += `┃ 🟡 Considere resolver os avisos quando possível.\n`;
      }
      
      report += `┃\n`;
      report += `┃ Use: diagnóstico detalhado\n`;
      report += `┃ Para ver todos os testes.\n`;
      report += `╰───────────────────────────────╯\n`;
    }

    // Footer
    report += `\n_Diagnóstico gerado pelo sistema de auto-teste v1.0_`;

    return {
      report,
      summary,
      errors: this.errors,
      warnings: this.warnings,
      testsRun: total,
      duration,
      overallStatus
    };
  }
}

/**
 * Função para executar diagnóstico rápido
 */
export async function runQuickDiagnostic() {
  const diagnostic = new BotDiagnostic();
  return await diagnostic.runFullDiagnostic({
    testModules: true,
    testDatabase: true,
    testFiles: false,
    testSystem: true,
    testConnections: false,
    testCommands: false,
    testPermissions: false,
    verbose: false
  });
}

/**
 * Função para executar diagnóstico completo
 */
export async function runFullDiagnostic(verbose = false) {
  const diagnostic = new BotDiagnostic();
  return await diagnostic.runFullDiagnostic({ verbose });
}

/**
 * Função para executar diagnóstico detalhado
 */
export async function runDetailedDiagnostic() {
  const diagnostic = new BotDiagnostic();
  return await diagnostic.runFullDiagnostic({ verbose: true });
}

/**
 * Função para diagnóstico específico de categoria
 */
export async function runCategoryDiagnostic(category) {
  const diagnostic = new BotDiagnostic();
  const options = {
    testModules: category === 'modules',
    testDatabase: category === 'database',
    testFiles: category === 'files',
    testSystem: category === 'system',
    testConnections: category === 'connections',
    testCommands: category === 'commands',
    testPermissions: category === 'permissions',
    verbose: true
  };
  return await diagnostic.runFullDiagnostic(options);
}

export { BotDiagnostic };
export default BotDiagnostic;
