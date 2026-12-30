undef $/; my $n=0; for my $f (@ARGV){ open F,$f; my $s=<F>; $s =~ s{/\*.*?\*/}{}gs; $s =~ s/:is\(\.dark,\s*\.dark \*\)//g;
while ($s =~ /:has(\((?:[^()]++|(?1))*\))[^{};,(]*?\*(?!=)[^{};]*/g) { my $h=substr($s,$-[0]-60<0?0:$-[0]-60,300); $h=~s/\s+/ /g; print "SLOW: $h\n";$n++ }
while ($s =~ /(?:^|[{};,])\s*((?::root|html|body)[^{};]*:has\([^{]{0,200})/g){print "ROOT: $1\n";$n++} } print "$n hits\n"
