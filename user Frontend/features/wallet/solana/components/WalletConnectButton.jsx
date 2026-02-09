'use client';

import { useState } from 'react';
import { useSolana } from '../providers/SolanaProvider';
import {
  useConnect,
  useDisconnect
} from '@wallet-standard/react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ChevronDown, Wallet, LogOut } from 'lucide-react';

function truncateAddress(address) {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function WalletIcon({ wallet, className }) {
  return (
    <Avatar className={className}>
      {wallet.icon && (
        <AvatarImage src={wallet.icon} alt={`${wallet.name} icon`} />
      )}
      <AvatarFallback>{wallet.name.slice(0, 2).toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}

function WalletMenuItem({ wallet, onConnect }) {
  const { setWalletAndAccount } = useSolana();
  const [isConnecting, connect] = useConnect(wallet);

  const handleConnect = async () => {
    if (isConnecting) return;

    try {
      const accounts = await connect();

      if (accounts && accounts.length > 0) {
        const account = accounts[0];
        setWalletAndAccount(wallet, account);
        onConnect();
      }
    } catch (err) {
      console.error(`Failed to connect ${wallet.name}:`, err);
    }
  };

  return (
    <button
      className="flex w-full items-center justify-between px-3 py-2.5 text-sm text-white outline-none hover:bg-white/10 focus:bg-white/10 rounded-lg transition-all disabled:pointer-events-none disabled:opacity-50"
      onClick={handleConnect}
      disabled={isConnecting}
    >
      <div className="flex items-center gap-2">
        <WalletIcon wallet={wallet} className="h-6 w-6" />
        <span className="font-medium">{wallet.name}</span>
      </div>
      {isConnecting && (
        <span className="text-xs text-purple-300">Connecting...</span>
      )}
    </button>
  );
}

function DisconnectButton({ wallet, onDisconnect }) {
  const { setWalletAndAccount } = useSolana();
  const [isDisconnecting, disconnect] = useDisconnect(wallet);

  const handleDisconnect = async () => {
    try {
      await disconnect();
      setWalletAndAccount(null, null);
      onDisconnect();
    } catch (err) {
      console.error('Failed to disconnect wallet:', err);
    }
  };

  return (
    <DropdownMenuItem
      className="text-red-400 hover:text-red-300 hover:bg-white/10 focus:text-red-300 focus:bg-white/10 cursor-pointer"
      onClick={handleDisconnect}
      disabled={isDisconnecting}
    >
      <LogOut className="mr-2 h-4 w-4" />
      {isDisconnecting ? 'Disconnecting...' : 'Disconnect'}
    </DropdownMenuItem>
  );
}

export function WalletConnectButton({ onWalletConnected }) {
  const { wallets, selectedWallet, selectedAccount, isConnected } = useSolana();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleConnect = () => {
    setDropdownOpen(false);
    if (onWalletConnected) {
      onWalletConnected();
    }
  };

  const handleDisconnect = () => {
    setDropdownOpen(false);
  };

  return (
    <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="min-w-[200px] h-12 justify-between bg-linear-to-r from-[#D100FF] to-[#8B5CF6] border-none text-white hover:from-[#DA00FF] hover:to-[#7C3AED] shadow-lg shadow-purple-500/40 rounded-2xl">
          {isConnected && selectedWallet && selectedAccount ? (
            <>
              <div className="flex items-center gap-2">
                <WalletIcon wallet={selectedWallet} className="h-4 w-4" />
                <span className="font-mono text-sm">
                  {truncateAddress(selectedAccount.address)}
                </span>
              </div>
              <ChevronDown className="ml-2 h-4 w-4" />
            </>
          ) : (
            <>
              <Wallet className="mr-2 h-4 w-4" />
              <span>Connect Wallet</span>
              <ChevronDown className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[280px] bg-white/10 backdrop-blur-2xl border-white/20 rounded-xl">
        {wallets.length === 0 ? (
          <p className="text-sm text-purple-200 p-3 text-center">
            No wallets detected. Please install Phantom or another Solana wallet.
          </p>
        ) : (
          <>
            {!isConnected ? (
              <>
                <DropdownMenuLabel className="text-white font-semibold">Available Wallets</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-white/10" />
                {wallets.map((wallet, index) => (
                  <WalletMenuItem
                    key={`${wallet.name}-${index}`}
                    wallet={wallet}
                    onConnect={handleConnect}
                  />
                ))}
              </>
            ) : (
              selectedWallet &&
              selectedAccount && (
                <>
                  <DropdownMenuLabel className="text-white font-semibold">Connected Wallet</DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <div className="px-2 py-1.5">
                    <div className="flex items-center gap-2">
                      <WalletIcon wallet={selectedWallet} className="h-6 w-6" />
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-white">
                          {selectedWallet.name}
                        </span>
                        <span className="text-xs text-purple-300 font-mono">
                          {truncateAddress(selectedAccount.address)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DisconnectButton
                    wallet={selectedWallet}
                    onDisconnect={handleDisconnect}
                  />
                </>
              )
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

